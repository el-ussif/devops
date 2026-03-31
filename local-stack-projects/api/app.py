from flask import Flask, jsonify

app = Flask(__name__)


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "message": "API is running"}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
