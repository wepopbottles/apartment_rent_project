const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");
const cors = require("cors");
const authMiddleware = require("./middleware/authMiddleware");

const pool = require("./db");

const multer = require("multer");

pool.query("SELECT NOW()", (err, res) => {
  if (err) {
    console.log(err);
  } else {
    console.log("PostgreSQL connected");
    console.log(res.rows);
  }
});

const app = express();

const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage,
});

/* =========================
   GET apartments
========================= */

app.get("/apartments", async (req, res) => {
  try {
    const {
      search,
      minPrice,
      maxPrice,
      rooms,
      sortBy,
      page = 1,
      limit = 10,

      north,
      south,
      east,
      west,
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    const offset = (pageNumber - 1) * limitNumber;

    let query = `
      SELECT *
      FROM apartments
      WHERE 1=1
    `;

    const values = [];

    if (search) {
      values.push(`%${search}%`);

      query += `
        AND title ILIKE
        $${values.length}
      `;
    }

    if (minPrice) {
      values.push(minPrice);

      query += `
        AND price >=
        $${values.length}
      `;
    }

    if (maxPrice) {
      values.push(maxPrice);

      query += `
        AND price <=
        $${values.length}
      `;
    }

    if (rooms) {
      values.push(rooms);

      query += `
        AND rooms =
        $${values.length}
      `;
    }

    if (north && south && east && west) {
      values.push(south);

      query += `
    AND lat >=
    $${values.length}
  `;

      values.push(north);

      query += `
    AND lat <=
    $${values.length}
  `;

      values.push(west);

      query += `
    AND lng >=
    $${values.length}
  `;

      values.push(east);

      query += `
    AND lng <=
    $${values.length}
  `;
    }

    let orderBy = "ORDER BY id DESC";

    if (sortBy === "price_asc") {
      orderBy = "ORDER BY price ASC";
    }

    if (sortBy === "price_desc") {
      orderBy = "ORDER BY price DESC";
    }

    if (sortBy === "area_desc") {
      orderBy = "ORDER BY area DESC";
    }

    if (north && south && east && west) {
      query += `
    ${orderBy}
  `;
    } else {
      query += `
    ${orderBy}
    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `;

      values.push(limitNumber);
      values.push(offset);
    }

    const result = await pool.query(query, values);

    res.json(result.rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.get("/apartments/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
        SELECT * FROM apartments
        WHERE id = $1
        `,
      [id],
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        error: "Apartment not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.get("/my-apartments", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT * FROM apartments
        WHERE owner_id = $1
        ORDER BY id DESC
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

app.get("/favorites", authMiddleware, async (req, res) => {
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

app.get("/messages/:apartmentId", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
          SELECT
            messages.*,
            users.email

          FROM messages

          JOIN users
          ON users.id =
          messages.sender_id

          WHERE apartment_id = $1

          ORDER BY created_at ASC
          `,
      [req.params.apartmentId],
    );

    res.json(result.rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.get("/dialogs", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT DISTINCT ON (a.id)
        a.id AS apartment_id,
        a.title AS apartment_title,
        m.text AS last_message,
        m.created_at,
        u.email AS with_user

      FROM messages m

      JOIN apartments a
        ON a.id = m.apartment_id

      JOIN users u
        ON u.id = m.sender_id

      WHERE
        a.owner_id = $1
        OR m.sender_id = $1

      ORDER BY a.id, m.created_at DESC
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

app.get("/profile/stats", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const apartmentsCount = await pool.query(
      `
      SELECT COUNT(*) as count
      FROM apartments
      WHERE owner_id = $1
      `,
      [userId],
    );

    const viewsCount = await pool.query(
      `
      SELECT COALESCE(SUM(views), 0) as total
      FROM apartments
      WHERE owner_id = $1
      `,
      [userId],
    );

    res.json({
      apartments: Number(apartmentsCount.rows[0].count),
      views: Number(viewsCount.rows[0].total),
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.get("/reviews/:apartmentId", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        reviews.*,
        users.email

      FROM reviews

      JOIN users
      ON users.id = reviews.user_id

      WHERE apartment_id = $1

      ORDER BY created_at DESC
      `,
      [req.params.apartmentId],
    );

    res.json(result.rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.delete("/favorites/:id", authMiddleware, async (req, res) => {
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

/* =========================
   POST apartment
========================= */

app.post(
  "/apartments",
  authMiddleware,
  upload.single("image"),
  async (req, res) => {
    try {
      const {
        title,
        price,
        lat,
        lng,
        description,
        rooms,
        area,
        floor,
        address,
      } = req.body;

      const owner_id = req.user.userId;

      if (!title?.trim()) {
        return res.status(400).json({
          error: "Введите название",
        });
      }

      if (!price || Number(price) <= 0) {
        return res.status(400).json({
          error: "Некорректная цена",
        });
      }

      if (!address?.trim()) {
        return res.status(400).json({
          error: "Введите адрес",
        });
      }

      const image = req.file ? `/uploads/${req.file.filename}` : null;

      const result = await pool.query(
        `
  INSERT INTO apartments
  (
    title,
    price,
    lat,
    lng,
    owner_id,
    image,
    description,
    rooms,
    area,
    floor,
    address
  )
  VALUES
  (
    $1,$2,$3,$4,$5,
    $6,$7,$8,$9,$10,$11
  )
  RETURNING *
  `,
        [
          title,
          price,
          lat,
          lng,
          owner_id,
          image,
          description,
          rooms,
          area,
          floor,
          address,
        ],
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.log(error);

      res.status(500).json({
        error: "Server error",
      });
    }
  },
);

app.delete("/apartments/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const apartmentResult = await pool.query(
      `
          SELECT * FROM apartments
          WHERE id = $1
          `,
      [id],
    );

    const apartment = apartmentResult.rows[0];

    if (!apartment) {
      return res.status(404).json({
        error: "Apartment not found",
      });
    }

    if (apartment.owner_id !== req.user.userId) {
      return res.status(403).json({
        error: "Forbidden",
      });
    }

    await pool.query(
      `
        DELETE FROM apartments
        WHERE id = $1
        `,
      [id],
    );

    res.json({
      message: "Apartment deleted",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.put("/apartments/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const { title, price } = req.body;

    const apartmentResult = await pool.query(
      `
          SELECT * FROM apartments
          WHERE id = $1
          `,
      [id],
    );

    const apartment = apartmentResult.rows[0];

    if (!apartment) {
      return res.status(404).json({
        error: "Apartment not found",
      });
    }

    if (apartment.owner_id !== req.user.userId) {
      return res.status(403).json({
        error: "Forbidden",
      });
    }

    const updatedApartment = await pool.query(
      `
          UPDATE apartments
          SET title = $1,
              price = $2
          WHERE id = $3
          RETURNING *
          `,
      [title, price, id],
    );

    res.json(updatedApartment.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;

    const existingUser = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email],
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        error: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await pool.query(
      `
      INSERT INTO users (email, password)
      VALUES ($1, $2)
      RETURNING id, email
      `,
      [email, hashedPassword],
    );

    const token = jwt.sign(
      {
        userId: newUser.rows[0].id,
      },
      "SECRET_KEY",
      {
        expiresIn: "7d",
      },
    );

    res.json({
      token,
      user: newUser.rows[0],
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (user.rows.length === 0) {
      return res.status(400).json({
        error: "User not found",
      });
    }

    const validPassword = await bcrypt.compare(password, user.rows[0].password);

    if (!validPassword) {
      return res.status(400).json({
        error: "Invalid password",
      });
    }

    const token = jwt.sign(
      {
        userId: user.rows[0].id,
      },
      "SECRET_KEY",
      {
        expiresIn: "7d",
      },
    );

    res.json({
      token,
      user: {
        id: user.rows[0].id,
        email: user.rows[0].email,
      },
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.post("/favorites/:id", authMiddleware, async (req, res) => {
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

app.post("/messages", authMiddleware, async (req, res) => {
  try {
    const { apartmentId, text } = req.body;

    const result = await pool.query(
      `
          INSERT INTO messages
          (
            apartment_id,
            sender_id,
            text
          )
          VALUES ($1, $2, $3)
          RETURNING *
          `,
      [apartmentId, req.user.userId, text],
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.post("/apartments/:id/view", async (req, res) => {
  try {
    const result = await pool.query(
      `
      UPDATE apartments
      SET views = views + 1
      WHERE id = $1
      RETURNING views
      `,
      [req.params.id],
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

app.post("/reviews", authMiddleware, async (req, res) => {
  try {
    const { apartmentId, rating, text } = req.body;

    const result = await pool.query(
      `
      INSERT INTO reviews
      (
        apartment_id,
        user_id,
        rating,
        text
      )
      VALUES ($1,$2,$3,$4)

      RETURNING *
      `,
      [apartmentId, req.user.userId, rating, text],
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "Server error",
    });
  }
});

/* =========================
   START SERVER
========================= */

const http = require("http");

const { Server } = require("socket.io");

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  },
});

const onlineUsers = {};

io.on("connection", (socket) => {
  console.log("User connected");

  socket.on("register_user", (userId) => {
    onlineUsers[userId] = socket.id;

    io.emit("online_users", Object.keys(onlineUsers));
  });

  socket.on("join_room", (room) => {
    socket.join(room);
  });

  socket.on("send_message", async (data) => {
    try {
      io.to(data.room).emit("receive_message", data);

      const apartment = await pool.query(
        `
      SELECT owner_id
      FROM apartments
      WHERE id = $1
      `,
        [data.apartmentId],
      );

      const ownerId = apartment.rows[0]?.owner_id;

      if (ownerId) {
        const payload = {
          message: "🔔 Новое сообщение",
          apartmentId: data.apartmentId,
        };

        const socketId = onlineUsers[ownerId];

        if (socketId) {
          io.to(socketId).emit("new_notification", payload);
        }
      }
    } catch (error) {
      console.log(error);
    }
  });

  socket.on("typing", (data) => {
    socket.to(data.room).emit("user_typing", data);
  });

  socket.on("disconnect", () => {
    for (const userId in onlineUsers) {
      if (onlineUsers[userId] === socket.id) {
        delete onlineUsers[userId];
      }
    }

    io.emit("online_users", Object.keys(onlineUsers));

    console.log("User disconnected");
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
