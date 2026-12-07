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
    print("  （手机和电脑要连同一个 WiFi）")
    print("  关掉这个窗口 = 停止")
    print("=" * 52)
    try:
        webbrowser.open(f"http://127.0.0.1:{PORT}")
    except Exception:
        pass
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("0.0.0.0", PORT), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n已停止")


if __name__ == "__main__":
    main()
