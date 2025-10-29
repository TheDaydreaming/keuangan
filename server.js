const express = require("express");
const bodyParser = require("body-parser");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = 3000;

// Database
const db = new sqlite3.Database("./database.db");

// Buat tabel jika belum ada
db.run(`
  CREATE TABLE IF NOT EXISTS transaksi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tanggal TEXT NOT NULL,
    keterangan TEXT,
    jenis TEXT CHECK(jenis IN ('pemasukan','pengeluaran')) NOT NULL,
    jumlah REAL NOT NULL
  )
`);

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// === API ===

// Ambil semua data + saldo
app.get("/api/transaksi", (req, res) => {
  db.all("SELECT * FROM transaksi ORDER BY tanggal DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    const pemasukan = rows
      .filter((r) => r.jenis === "pemasukan")
      .reduce((sum, r) => sum + r.jumlah, 0);
    const pengeluaran = rows
      .filter((r) => r.jenis === "pengeluaran")
      .reduce((sum, r) => sum + r.jumlah, 0);
    const saldo = pemasukan - pengeluaran;

    res.json({ data: rows, saldo, pemasukan, pengeluaran });
  });
});

// Tambah data
app.post("/api/transaksi", (req, res) => {
  const { tanggal, keterangan, jenis, jumlah } = req.body;
  db.run(
    "INSERT INTO transaksi (tanggal, keterangan, jenis, jumlah) VALUES (?, ?, ?, ?)",
    [tanggal, keterangan, jenis, jumlah],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID });
    }
  );
});

// Hapus data
app.delete("/api/transaksi/:id", (req, res) => {
  db.run("DELETE FROM transaksi WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

app.listen(PORT, () => {
  console.log(`✅ Server jalan di http://localhost:${PORT}`);
});
