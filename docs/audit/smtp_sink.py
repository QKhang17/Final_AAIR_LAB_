"""Local SMTP sink for isolated audit. Discards messages without logging them."""
import socketserver

class Handler(socketserver.StreamRequestHandler):
    def reply(self, text):
        self.wfile.write((text+'\r\n').encode()); self.wfile.flush()
    def handle(self):
        self.reply('220 localhost audit SMTP')
        data=False
        while line:=self.rfile.readline(65536):
            if data:
                if line.rstrip(b'\r\n')==b'.':
                    data=False; self.reply('250 accepted')
                continue
            command=line.split(b' ',1)[0].strip().upper()
            if command in (b'EHLO',b'HELO'): self.reply('250 localhost')
            elif command==b'DATA': data=True; self.reply('354 end with dot')
            elif command==b'QUIT': self.reply('221 goodbye'); break
            elif command in (b'MAIL',b'RCPT',b'RSET',b'NOOP'): self.reply('250 ok')
            else: self.reply('502 unsupported')

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address=True
    daemon_threads=True

if __name__=='__main__':
    with Server(('127.0.0.1',11025),Handler) as server: server.serve_forever()
