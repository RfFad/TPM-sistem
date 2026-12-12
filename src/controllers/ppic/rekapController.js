const db = require('../../config/database2');
const { buildWhere, KPI_COLS, mapKpi, httpError } = require('../../helpers/oee');

const GROUPS = {
  minggu: `
    CONCAT(
      DATE_FORMAT(p.tanggal, '%Y-%m'),
      '-W',
      LEAST(
        4,
        CEIL(
          DAYOFMONTH(p.tanggal) * 4 /
          DAY(LAST_DAY(p.tanggal))
        )
      )
    )
  `,
  bulan: "DATE_FORMAT(p.tanggal, '%Y-%m')",
  tahun: "YEAR(p.tanggal)",
};

/** Rekap per minggu / bulan / tahun */
exports.rekap = async (req, res) => {
  const level = req.query.level || 'bulan';

  const groupExpr = GROUPS[level];

  if (!groupExpr) {
    throw httpError(400, 'level harus minggu, bulan, atau tahun');
  }

  const w = buildWhere(req.query);

 const [rows] = await db.query(
  `SELECT
      ${groupExpr} AS kunci,
      MIN(p.tanggal) AS mulai,
      MAX(p.tanggal) AS selesai,
      COUNT(DISTINCT p.tanggal) AS hari_produksi,
      ${KPI_COLS}
   FROM produksi p
   ${w.sql}
   GROUP BY kunci
   ORDER BY kunci ASC`,
  w.params
);

  res.json({
    ok: true,
    level,
    rows: rows.map((r) => ({
      kunci: String(r.kunci),
      mulai: r.mulai,
      selesai: r.selesai,
      hari_produksi: Number(r.hari_produksi) || 0,
      ...mapKpi(r),
    })),
  });
};