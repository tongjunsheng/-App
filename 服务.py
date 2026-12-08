# -*- coding: utf-8 -*-
"""
单词卡 · 手机版本地服务器
只做一件事：把这个文件夹用 HTTP 发出去，方便手机浏览器打开并「添加到主屏幕」。
电脑关了或这个窗口关了，手机就打不开了 —— 这是正常的，它就是局域网共享。
"""
import http.server
import os
import socket
import socketserver
import webbrowser

PORT = 8778
DIRECT_PORT = 80
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)

# 补上 PWA 需要的 MIME 类型
http.server.SimpleHTTPRequestHandler.extensions_map.update({
    ".webmanifest": "application/manifest+json",
    ".json": "application/json",
})


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass  # 安静点，别刷屏

    def end_headers(self):
        # 打包后的 App 跨域访问局域网词库/课程目录时放行
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        # 手机浏览器不要缓存 HTML / 配置，避免刷新后还看到旧页面
        if self.path.endswith(('.html', '.webmanifest', '.js', '.json')):
            self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()


def main():
    ip = lan_ip()
    print("=" * 52)
    print("  单词卡 · 手机版已启动")
    print(f"  电脑上打开：http://127.0.0.1:{PORT}")
    print(f"  手机上打开：http://{ip}:{PORT}")

    http.server.ThreadingHTTPServer.allow_reuse_address = True
    main_server = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    servers = [main_server]
    try:
        direct_server = http.server.ThreadingHTTPServer(("0.0.0.0", DIRECT_PORT), Handler)
        servers.append(direct_server)
        print(f"  手机直连：http://{ip}")
    except Exception as e:
        print(f"  80 端口未启用：{e}")

    import threading
    for server in servers[1:]:
        threading.Thread(target=server.serve_forever, daemon=True).start()

    print("  （手机和电脑要连同一个 WiFi）")
    print("  关掉这个窗口 = 停止")
    print("=" * 52)
    try:
        webbrowser.open(f"http://127.0.0.1:{PORT}")
    except Exception:
        pass
    try:
        main_server.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止")


if __name__ == "__main__":
    main()
