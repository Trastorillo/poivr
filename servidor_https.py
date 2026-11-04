# Servidor HTTPS local para probar Carioca de Luz en las Quest sin flags.
# Uso (en la carpeta del juego):  python servidor_https.py
# En las Quest: https://<IP-DE-TU-PC>:8443/index.html  -> "Avanzado" -> "Continuar" (certificado propio)
import http.server, ssl, os
aqui = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(('0.0.0.0', 8443), http.server.SimpleHTTPRequestHandler)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(os.path.join(aqui, 'cert.pem'), os.path.join(aqui, 'clave.pem'))
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
print('Sirviendo en https://0.0.0.0:8443  (Ctrl+C para parar)')
srv.serve_forever()
