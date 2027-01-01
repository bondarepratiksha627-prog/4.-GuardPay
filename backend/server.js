const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

/* =========================================================
   MYSQL CONNECTION
   ========================================================= */

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "guardpay",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/* =========================================================
   CONSTANTS
   ========================================================= */

const DEFAULT_BALANCE = 25000;
const MONTHLY_LIMIT = 10000;

const REGISTRATION_OTP = "123456";
const PAYMENT_OTP = "1234";
const PAYMENT_PIN = "2580";

/* =========================================================
   HELPERS
   ========================================================= */

function cleanMobile(value) {
  return String(value || "").replace(/\D/g, "").slice(-10);
}

function cleanAadhaar(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 12);
}

function cleanText(value) {
  return String(value || "").trim();
}

function isValidMobile(value) {
  return /^\d{10}$/.test(value);
}

function isValidAadhaar(value) {
  return /^\d{12}$/.test(value);
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/* =========================================================
   DATABASE SETUP
   ========================================================= */

async function setupDatabase() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_mobile VARCHAR(10),
        receiver VARCHAR(100),
        amount DECIMAL(10,2),
        status VARCHAR(50),
        risk VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Database connected successfully.");
    console.log("GuardPay database is ready.");
  } catch (error) {
    console.error("Database setup error:", error.message);
  }
}

/* =========================================================
   ROOT
   ========================================================= */

app.get("/", (req, res) => {
  res.json({
    project: "GuardPay",
    status: "Backend Connected",
    security: "Active",
  });
});

/* =========================================================
   HEALTH
   ========================================================= */

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "GuardPay Backend is running successfully!",
  });
});

/* =========================================================
   REGISTER
   ========================================================= */

app.post("/api/register", async (req, res) => {
  try {
    const {
      fullName,
      name,
      mobile,
      email,
      password,
      parentMobile,
      aadhaar,
      parentAadhaar,
    } = req.body;

    const finalName = cleanText(fullName || name);
    const cleanMobileNumber = cleanMobile(mobile);
    const cleanParentMobile = cleanMobile(parentMobile);
    const cleanAadhaarNumber = cleanAadhaar(aadhaar);
    const cleanParentAadhaar = cleanAadhaar(parentAadhaar);
    const cleanEmail = cleanText(email);

    if (
      !finalName ||
      !cleanMobileNumber ||
      !cleanEmail ||
      !password ||
      !cleanParentMobile ||
      !cleanAadhaarNumber ||
      !cleanParentAadhaar
    ) {
      return res.status(400).json({
        success: false,
        message: "All registration fields are required",
      });
    }

    if (!isValidMobile(cleanMobileNumber)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits",
      });
    }

    if (!isValidMobile(cleanParentMobile)) {
      return res.status(400).json({
        success: false,
        message: "Parent mobile number must be 10 digits",
      });
    }

    if (!isValidAadhaar(cleanAadhaarNumber)) {
      return res.status(400).json({
        success: false,
        message: "Aadhaar number must be 12 digits",
      });
    }

    if (!isValidAadhaar(cleanParentAadhaar)) {
      return res.status(400).json({
        success: false,
        message: "Parent Aadhaar number must be 12 digits",
      });
    }

    const [existingRows] = await db.query(
      "SELECT id, otp_verified FROM users WHERE mobile = ? LIMIT 1",
      [cleanMobileNumber]
    );

    if (existingRows.length > 0) {
      if (Number(existingRows[0].otp_verified) === 1) {
        return res.status(409).json({
          success: false,
          message: "Mobile number is already registered",
        });
      }

      await db.query(
        "DELETE FROM users WHERE mobile = ?",
        [cleanMobileNumber]
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `
      INSERT INTO users
      (
        name,
        mobile,
        email,
        password,
        parent_mobile,
        aadhaar,
        parent_aadhaar,
        balance,
        otp,
        otp_verified,
        parent_approved,
        monthly_limit,
        monthly_spending
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        finalName,
        cleanMobileNumber,
        cleanEmail,
        hashedPassword,
        cleanParentMobile,
        cleanAadhaarNumber,
        cleanParentAadhaar,
        DEFAULT_BALANCE,
        REGISTRATION_OTP,
        0,
        0,
        MONTHLY_LIMIT,
        0,
      ]
    );

    return res.json({
      success: true,
      message: "Registration successful. Parent OTP sent.",
      demoOtp: REGISTRATION_OTP,
      userId: result.insertId,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
      error: error.message,
    });
  }
});

/* =========================================================
   REQUEST PARENT OTP
   ========================================================= */

app.post("/api/register/request-parent-otp", async (req, res) => {
  try {
    const {
      name,
      mobile,
      email,
      password,
      parentMobile,
      aadhaar,
      parentAadhaar,
    } = req.body;

    const finalName = cleanText(name);
    const cleanMobileNumber = cleanMobile(mobile);
    const cleanParentMobile = cleanMobile(parentMobile);
    const cleanAadhaarNumber = cleanAadhaar(aadhaar);
    const cleanParentAadhaar = cleanAadhaar(parentAadhaar);
    const cleanEmail = cleanText(email);

    console.log(
      "REGISTER REQUEST:",
      cleanMobileNumber,
      finalName
    );

    if (
      !finalName ||
      !cleanMobileNumber ||
      !cleanEmail ||
      !password ||
      !cleanParentMobile ||
      !cleanAadhaarNumber ||
      !cleanParentAadhaar
    ) {
      return res.status(400).json({
        success: false,
        message: "All registration fields are required",
      });
    }

    if (!isValidMobile(cleanMobileNumber)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be exactly 10 digits",
      });
    }

    if (!isValidMobile(cleanParentMobile)) {
      return res.status(400).json({
        success: false,
        message: "Parent mobile number must be exactly 10 digits",
      });
    }

    if (!isValidAadhaar(cleanAadhaarNumber)) {
      return res.status(400).json({
        success: false,
        message: "Aadhaar number must be exactly 12 digits",
      });
    }

    if (!isValidAadhaar(cleanParentAadhaar)) {
      return res.status(400).json({
        success: false,
        message: "Parent Aadhaar number must be exactly 12 digits",
      });
    }

    const [existingRows] = await db.query(
      `
      SELECT
        id,
        otp_verified
      FROM users
      WHERE mobile = ?
      LIMIT 1
      `,
      [cleanMobileNumber]
    );

    if (existingRows.length > 0) {
      if (Number(existingRows[0].otp_verified) === 1) {
        return res.status(409).json({
          success: false,
          message: "Mobile number is already registered",
        });
      }

      // Delete incomplete old registration
      await db.query(
        "DELETE FROM users WHERE mobile = ?",
        [cleanMobileNumber]
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `
      INSERT INTO users
      (
        name,
        mobile,
        email,
        password,
        parent_mobile,
        aadhaar,
        parent_aadhaar,
        balance,
        otp,
        otp_verified,
        parent_approved,
        monthly_limit,
        monthly_spending
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        finalName,
        cleanMobileNumber,
        cleanEmail,
        hashedPassword,
        cleanParentMobile,
        cleanAadhaarNumber,
        cleanParentAadhaar,
        DEFAULT_BALANCE,
        REGISTRATION_OTP,
        0,
        0,
        MONTHLY_LIMIT,
        0,
      ]
    );

    console.log(
      "REGISTRATION SAVED. USER ID:",
      result.insertId,
      "MOBILE:",
      cleanMobileNumber
    );

    return res.json({
      success: true,
      message: "Parent OTP sent successfully",
      demoOtp: REGISTRATION_OTP,
      userId: result.insertId,
    });
  } catch (error) {
    console.error(
      "REQUEST PARENT OTP ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to send Parent OTP",
      error: error.message,
    });
  }
});

/* =========================================================
   VERIFY REGISTRATION PARENT OTP
   ========================================================= */

app.post("/api/register/verify-parent-otp", async (req, res) => {
  try {
    const mobile = cleanMobile(req.body.mobile);
    const otp = cleanText(req.body.otp);

    console.log(
      "VERIFY PARENT OTP:",
      mobile,
      otp
    );

    if (!isValidMobile(mobile) || !otp) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and OTP are required",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "OTP must be 6 digits",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        id,
        name,
        mobile,
        email,
        otp,
        otp_verified,
        parent_approved
      FROM users
      WHERE mobile = ?
      LIMIT 1
      `,
      [mobile]
    );

    console.log(
      "USER FOUND FOR OTP:",
      rows.length
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message:
          "User not found. Please register again.",
      });
    }

    const user = rows[0];

    if (Number(user.otp_verified) === 1) {
      return res.status(409).json({
        success: false,
        message: "Registration is already verified",
      });
    }

    if (String(user.otp) !== String(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Parent OTP",
      });
    }

    await db.query(
      `
      UPDATE users
      SET
        parent_approved = 1,
        otp_verified = 1,
        otp = NULL
      WHERE id = ?
      `,
      [user.id]
    );

    console.log(
      "REGISTRATION VERIFIED:",
      mobile
    );

    return res.json({
      success: true,
      message:
        "Parent OTP verified successfully. Registration completed.",
      user: {
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        parentApproved: true,
        otpVerified: true,
      },
    });
  } catch (error) {
    console.error(
      "VERIFY REGISTRATION OTP ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "OTP verification failed",
      error: error.message,
    });
  }
});

/* =========================================================
   GENERAL OTP VERIFY
   ========================================================= */

app.post("/api/verify-otp", async (req, res) => {
  try {
    const mobile = cleanMobile(req.body.mobile);
    const otp = cleanText(req.body.otp);

    if (!isValidMobile(mobile) || !otp) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and OTP are required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT id, otp
      FROM users
      WHERE mobile = ?
      LIMIT 1
      `,
      [mobile]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (String(rows[0].otp) !== String(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    await db.query(
      `
      UPDATE users
      SET otp_verified = 1
      WHERE id = ?
      `,
      [rows[0].id]
    );

    return res.json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("VERIFY OTP ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed",
      error: error.message,
    });
  }
});

/* =========================================================
   LOGIN
   ========================================================= */

app.post("/api/login", async (req, res) => {
  try {
    const mobile = cleanMobile(req.body.mobile);
    const password = cleanText(req.body.password);

    console.log("LOGIN REQUEST:", mobile);

    if (!isValidMobile(mobile) || !password) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and password are required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT *
      FROM users
      WHERE mobile = ?
      LIMIT 1
      `,
      [mobile]
    );

    console.log(
      "LOGIN USER FOUND:",
      rows.length
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message:
          "User not found. Please register first.",
      });
    }

    const user = rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    if (Number(user.otp_verified) !== 1) {
      return res.status(403).json({
        success: false,
        message:
          "Please complete Parent OTP verification first.",
      });
    }

    return res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user.id,
        fullName: user.name,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        balance: Number(user.balance || 0),
        monthlyLimit: Number(
          user.monthly_limit || MONTHLY_LIMIT
        ),
        monthlySpending: Number(
          user.monthly_spending || 0
        ),
        parentApproved:
          Number(user.parent_approved) === 1,
        otpVerified:
          Number(user.otp_verified) === 1,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
});

/* =========================================================
   GET USER
   ========================================================= */

app.get("/api/user/:mobile", async (req, res) => {
  try {
    const mobile = cleanMobile(req.params.mobile);

    const [rows] = await db.query(
      `
      SELECT
        id,
        name,
        mobile,
        email,
        parent_mobile,
        aadhaar,
        parent_aadhaar,
        balance,
        otp_verified,
        parent_approved,
        monthly_limit,
        monthly_spending,
        created_at
      FROM users
      WHERE mobile = ?
      LIMIT 1
      `,
      [mobile]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const user = rows[0];

    return res.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.name,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        parentMobile: user.parent_mobile,
        aadhaar: user.aadhaar,
        parentAadhaar: user.parent_aadhaar,
        balance: Number(user.balance || 0),
        monthlyLimit: Number(
          user.monthly_limit || MONTHLY_LIMIT
        ),
        monthlySpending: Number(
          user.monthly_spending || 0
        ),
        parentApproved:
          Number(user.parent_approved) === 1,
        otpVerified:
          Number(user.otp_verified) === 1,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error("GET USER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user",
      error: error.message,
    });
  }
});

/* =========================================================
   PARENT APPROVAL
   ========================================================= */

app.post("/api/parent-approval", async (req, res) => {
  try {
    const mobile = cleanMobile(req.body.mobile);
    const parentMobile = cleanMobile(
      req.body.parentMobile
    );
    const aadhaar = cleanAadhaar(req.body.aadhaar);
    const parentAadhaar = cleanAadhaar(
      req.body.parentAadhaar
    );

    if (!isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Valid mobile number is required",
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM users WHERE mobile = ? LIMIT 1",
      [mobile]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await db.query(
      `
      UPDATE users
      SET
        parent_mobile = ?,
        aadhaar = ?,
        parent_aadhaar = ?,
        parent_approved = 1
      WHERE id = ?
      `,
      [
        parentMobile,
        aadhaar,
        parentAadhaar,
        rows[0].id,
      ]
    );

    return res.json({
      success: true,
      message: "Parent approval completed",
    });
  } catch (error) {
    console.error(
      "PARENT APPROVAL ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Parent approval failed",
      error: error.message,
    });
  }
});

/* =========================================================
   PAYMENT
   ========================================================= */

app.post("/api/payment", async (req, res) => {
  const connection = await db.getConnection();

  try {
    const mobile = cleanMobile(req.body.mobile);

    // App.jsx sends "receiver"
    const receiver = cleanText(
      req.body.receiver ||
      req.body.receiverName
    );

    const amount = toNumber(req.body.amount);

    // App.jsx sends risk
    const frontendRisk = cleanText(
      req.body.risk
    );

    console.log(
      "PAYMENT REQUEST:",
      mobile,
      receiver,
      amount,
      frontendRisk
    );

    if (
      !isValidMobile(mobile) ||
      !receiver ||
      amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details are required",
      });
    }

    if (amount > 8000) {
      return res.status(403).json({
        success: false,
        message:
          "Payment blocked by fraud detection. Amount above ₹8,000 is not allowed.",
        fraudStatus: "Blocked",
      });
    }

    await connection.beginTransaction();

    const [userRows] = await connection.query(
      `
      SELECT
        id,
        mobile,
        balance,
        monthly_limit,
        monthly_spending
      FROM users
      WHERE mobile = ?
      LIMIT 1
      FOR UPDATE
      `,
      [mobile]
    );

    if (userRows.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message:
          "User not found. Please login again.",
      });
    }

    const user = userRows[0];

    const balance = Number(user.balance || 0);
    const monthlyLimit = Number(
      user.monthly_limit || MONTHLY_LIMIT
    );
    const monthlySpending = Number(
      user.monthly_spending || 0
    );

    const remainingMonthlyLimit =
      monthlyLimit - monthlySpending;

    if (amount > balance) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    if (amount > remainingMonthlyLimit) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Monthly transaction limit exceeded",
      });
    }

    /*
      Fraud logic:

      > ₹8000 = Blocked
      >= ₹5000 = High / Parent Approved
      < ₹5000 = Low
    */

    let paymentRisk = "LOW";
    let fraudStatus = "Safe";

    if (amount >= 5000) {
      paymentRisk =
        frontendRisk ||
        "HIGH - Parent Approved";

      fraudStatus = "Review";
    } else {
      paymentRisk =
        frontendRisk || "LOW";

      fraudStatus = "Safe";
    }

    const newBalance =
      balance - amount;

    const newMonthlySpending =
      monthlySpending + amount;

    const newRemainingLimit =
      monthlyLimit - newMonthlySpending;

    await connection.query(
      `
      UPDATE users
      SET
        balance = ?,
        monthly_spending = ?
      WHERE id = ?
      `,
      [
        newBalance,
        newMonthlySpending,
        user.id,
      ]
    );

    /*
      IMPORTANT:
      This matches your EXISTING transactions table:

      id
      user_mobile
      receiver
      amount
      status
      risk
      created_at
    */

    const [transactionResult] =
      await connection.query(
        `
        INSERT INTO transactions
        (
          user_mobile,
          receiver,
          amount,
          status,
          risk
        )
        VALUES (?, ?, ?, ?, ?)
        `,
        [
          mobile,
          receiver,
          amount,
          "Successful",
          paymentRisk,
        ]
      );

    await connection.commit();

    console.log(
      "PAYMENT SUCCESS:",
      transactionResult.insertId
    );

    return res.json({
      success: true,
      message: "Payment successful",

      // TOP LEVEL fields for App.jsx
      remainingBalance: newBalance,
      monthlyUsed: newMonthlySpending,
      remainingMonthlyLimit:
        newRemainingLimit,

      transactionId:
        transactionResult.insertId,

      fraudStatus,

      risk: paymentRisk,

      payment: {
        receiverName: receiver,
        amount,
        fraudStatus,
        remainingBalance: newBalance,
        remainingLimit:
          newRemainingLimit,
      },
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error(
        "ROLLBACK ERROR:",
        rollbackError.message
      );
    }

    console.error(
      "PAYMENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Payment failed",
      error: error.message,
    });
  } finally {
    connection.release();
  }
});

/* =========================================================
   GET TRANSACTIONS
   ========================================================= */

app.get(
  "/api/transactions/:mobile",
  async (req, res) => {
    try {
      const mobile = cleanMobile(
        req.params.mobile
      );

      if (!isValidMobile(mobile)) {
        return res.status(400).json({
          success: false,
          message: "Invalid mobile number",
        });
      }

      const [rows] = await db.query(
        `
        SELECT
          id,
          user_mobile,
          receiver,
          amount,
          status,
          risk,
          created_at
        FROM transactions
        WHERE user_mobile = ?
        ORDER BY created_at DESC, id DESC
        `,
        [mobile]
      );

      /*
        Return fields exactly as App.jsx expects:
        receiver
        amount
        status
        date
        risk
      */

      const transactions =
        rows.map((transaction) => ({
          id: transaction.id,
          receiver:
            transaction.receiver,
          amount:
            Number(transaction.amount || 0),
          status:
            transaction.status,
          date:
            transaction.created_at,
          risk:
            transaction.risk,
        }));

      return res.json({
        success: true,
        transactions,
      });
    } catch (error) {
      console.error(
        "GET TRANSACTIONS ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Unable to fetch transactions",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   DASHBOARD
   ========================================================= */

app.get(
  "/api/dashboard/:mobile",
  async (req, res) => {
    try {
      const mobile = cleanMobile(
        req.params.mobile
      );

      const [rows] = await db.query(
        `
        SELECT
          id,
          name,
          mobile,
          balance,
          monthly_limit,
          monthly_spending,
          parent_approved,
          otp_verified
        FROM users
        WHERE mobile = ?
        LIMIT 1
        `,
        [mobile]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const user = rows[0];

      return res.json({
        success: true,

        userName: user.name,

        balance:
          Number(user.balance || 0),

        monthlyLimit:
          Number(
            user.monthly_limit ||
            MONTHLY_LIMIT
          ),

        monthlySpending:
          Number(
            user.monthly_spending || 0
          ),

        remainingMonthlyLimit:
          Number(
            user.monthly_limit ||
            MONTHLY_LIMIT
          ) -
          Number(
            user.monthly_spending || 0
          ),

        parentApproved:
          Number(user.parent_approved) === 1,

        otpVerified:
          Number(user.otp_verified) === 1,
      });
    } catch (error) {
      console.error(
        "DASHBOARD ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load dashboard",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   RESET MONTHLY LIMIT
   ========================================================= */

app.post(
  "/api/reset-monthly-limit",
  async (req, res) => {
    try {
      const mobile = cleanMobile(
        req.body.mobile
      );

      if (!isValidMobile(mobile)) {
        return res.status(400).json({
          success: false,
          message: "Valid mobile number required",
        });
      }

      const [result] = await db.query(
        `
        UPDATE users
        SET monthly_spending = 0
        WHERE mobile = ?
        `,
        [mobile]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      return res.json({
        success: true,
        message:
          "Monthly spending reset successfully",
      });
    } catch (error) {
      console.error(
        "RESET MONTHLY LIMIT ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Unable to reset monthly limit",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   404 ROUTE
   ========================================================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    route: req.originalUrl,
  });
});

/* =========================================================
   SERVER START
   ========================================================= */

async function startServer() {
  try {
    await setupDatabase();

    app.listen(PORT, () => {
      console.log(
        `GuardPay Backend running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "SERVER START ERROR:",
      error
    );
  }
}

startServer();