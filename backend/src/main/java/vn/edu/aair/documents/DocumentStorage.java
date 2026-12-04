package vn.edu.aair.documents;

import vn.edu.aair.workflow.WorkspaceService;
import org.apache.pdfbox.Loader;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Service
public class DocumentStorage {
    public byte[] readPdf(MultipartFile file) throws IOException {
        if(file.isEmpty() || file.getSize()>50L*1024*1024) throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"The file must not be empty or exceed 50 MB");
        String name=file.getOriginalFilename()==null?"document":file.getOriginalFilename();
        if(name.length()>255 || !name.toLowerCase().endsWith(".pdf"))
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"Only PDF files are supported; file names must be at most 255 characters");
        byte[] content=file.getBytes();
        if(content.length<5 || !new String(content,0,5,StandardCharsets.US_ASCII).equals("%PDF-"))
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"The file is not a valid PDF");
        try (var pdf = Loader.loadPDF(content)) {
            if (pdf.isEncrypted() || pdf.getNumberOfPages() < 1) {
                throw WorkspaceService.error(HttpStatus.BAD_REQUEST, "The PDF must have at least one page and must not be encrypted");
            }
        } catch (IOException error) {
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST, "Could not read the PDF structure");
        }
        return content;
    }
}
