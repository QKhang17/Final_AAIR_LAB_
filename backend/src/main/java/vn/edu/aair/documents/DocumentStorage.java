package vn.edu.aair.documents;

import vn.edu.aair.workflow.WorkspaceService;
import org.apache.pdfbox.Loader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

@Service
public class DocumentStorage {
    private static final Logger LOG = LoggerFactory.getLogger(DocumentStorage.class);
    private static final String PDF_KEY_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.pdf";

    private final ObjectProvider<S3Client> s3Client;
    private final String provider;
    private final String bucket;

    public DocumentStorage(ObjectProvider<S3Client> s3Client,
                           @Value("${app.storage.provider:database}") String provider,
                           @Value("${app.storage.s3.bucket:}") String bucket) {
        this.s3Client = s3Client;
        this.provider = provider;
        this.bucket = bucket;
    }

    public StoredPdf storePdf(MultipartFile file) throws IOException {
        if(file.isEmpty() || file.getSize()>50L*1024*1024) throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"The file must not be empty or exceed 50 MB");
        String name=file.getOriginalFilename()==null?"document":file.getOriginalFilename();
        if(name.length()>255 || !name.toLowerCase().endsWith(".pdf"))
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"Only PDF files are supported; file names must be at most 255 characters");
        byte[] content=file.getBytes();
        validatePdf(content,HttpStatus.BAD_REQUEST);
        return storeContent(content,null);
    }

    public StoredPdf storeExistingPdf(byte[] content,long documentId) {
        if(content==null||content.length==0||content.length>50L*1024*1024)
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"The stored PDF is empty or exceeds 50 MB");
        validatePdf(content,HttpStatus.UNPROCESSABLE_ENTITY);
        String migrationKey=UUID.nameUUIDFromBytes(("aair-document-"+documentId).getBytes(StandardCharsets.UTF_8))+".pdf";
        return storeContent(content,migrationKey);
    }

    private void validatePdf(byte[] content,HttpStatus errorStatus) {
        if(content.length<5 || !new String(content,0,5,StandardCharsets.US_ASCII).equals("%PDF-"))
            throw WorkspaceService.error(errorStatus,"The file is not a valid PDF");
        try (var pdf = Loader.loadPDF(content)) {
            if (pdf.isEncrypted() || pdf.getNumberOfPages() < 1) {
                throw WorkspaceService.error(errorStatus, "The PDF must have at least one page and must not be encrypted");
            }
        } catch (IOException error) {
            throw WorkspaceService.error(errorStatus, "Could not read the PDF structure");
        }
    }

    public boolean usesObjectStorage() { return "s3".equalsIgnoreCase(provider); }

    private StoredPdf storeContent(byte[] content,String requestedKey) {
        if (!"s3".equalsIgnoreCase(provider)) return new StoredPdf(null, content, content.length);
        String key = requestedKey==null?UUID.randomUUID()+".pdf":requestedKey;
        try {
            s3Client.getObject().putObject(PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType("application/pdf")
                    .contentLength((long) content.length)
                    .build(), RequestBody.fromBytes(content));
            return new StoredPdf(key, null, content.length);
        } catch (RuntimeException error) {
            LOG.error("PDF object upload failed", error);
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "The PDF could not be stored. Please try again.");
        }
    }

    public byte[] readDocument(Map<String,Object> document) {
        Object keyValue = document.get("storage_key");
        if (keyValue != null && !String.valueOf(keyValue).isBlank()) {
            String key = String.valueOf(keyValue);
            if (!key.matches(PDF_KEY_PATTERN)) throw WorkspaceService.error(HttpStatus.INTERNAL_SERVER_ERROR, "The stored document reference is invalid");
            try {
                return s3Client.getObject().getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(key).build()).asByteArray();
            } catch (RuntimeException error) {
                LOG.error("PDF object download failed", error);
                Object legacyData = document.get("file_data");
                if (legacyData instanceof byte[] bytes && bytes.length > 0) {
                    LOG.warn("Using retained database copy for document with an unavailable S3 object");
                    return bytes;
                }
                throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "The PDF could not be loaded. Please try again.");
            }
        }
        Object data = document.get("file_data");
        if (data instanceof byte[] bytes && bytes.length > 0) return bytes;
        throw WorkspaceService.error(HttpStatus.CONFLICT, "This document has no PDF data. A Manager must upload it again");
    }

    public void deleteDocument(String key) {
        if (key == null || key.isBlank()) return;
        if (!key.matches(PDF_KEY_PATTERN)) throw WorkspaceService.error(HttpStatus.INTERNAL_SERVER_ERROR, "The stored document reference is invalid");
        try {
            s3Client.getObject().deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (RuntimeException error) {
            LOG.error("PDF object delete failed", error);
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "The PDF could not be deleted. Please try again.");
        }
    }

    public record StoredPdf(String storageKey, byte[] databaseContent, long size) {}
}
