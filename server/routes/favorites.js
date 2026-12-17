const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const pool = require("../db");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
          SELECT apartments.*
          FROM favorites

          JOIN apartments
          ON apartments.id =
          favorites.apartment_id

          WHERE favorites.user_id = $1
          `,
      [req.user.userId],
    );

    res.json(result.rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

router.post("/:id", authMiddleware, async (req, res) => {
  try {
    const apartmentId = req.params.id;

    const userId = req.user.userId;

    const existing = await pool.query(
      `
          SELECT * FROM favorites
          WHERE user_id = $1
          AND apartment_id = $2
          `,
      [userId, apartmentId],
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        error: "Already in favorites",
      });
    }

    const result = await pool.query(
      `
          INSERT INTO favorites
          (user_id, apartment_id)
          VALUES ($1, $2)
          RETURNING *
          `,
      [userId, apartmentId],
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    await pool.query(
      `
        DELETE FROM favorites
        WHERE user_id = $1
        AND apartment_id = $2
        `,
      [req.user.userId, req.params.id],
    );

    res.json({
      message: "Removed from favorites",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

module.exports = router;
