import { useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  const [page, setPage] = useState("login");

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");

  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");

  const [transactions, setTransactions] = useState([]);
  const [risk, setRisk] = useState(null);

  // REGISTER
  const handleRegister = async (e) => {
  e.preventDefault();

  if (!name || !mobile || !email || !password) {
    alert("Please fill all details");
    return;
  }

  if (mobile.length !== 10) {
    alert("Please enter a valid 10-digit mobile number");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        mobile,
        email,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert("❌ " + data.message);
      return;
    }

    alert("✅ " + data.message);

    setPage("login");
  } catch (error) {
    console.error(error);
    alert("❌ Backend connection failed!");
  }
};

  // LOGIN + BACKEND CONNECTION
  const handleLogin = async (e) => {
  e.preventDefault();

  if (!mobile || !password) {
    alert("Please enter mobile number and password");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mobile,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert("❌ " + data.message);
      return;
    }

    alert("✅ " + data.message);

    setPage("dashboard");
  } catch (error) {
    console.error("Login Error:", error);
    alert("❌ Backend connection failed!");
  }
};

  // PAYMENT
  const handlePayment = (e) => {
    e.preventDefault();

    if (!receiver || !amount) {
      alert("Please enter UPI ID and amount");
      return;
    }

    setOtp("");
    setPage("otp");
  };

  // OTP
  const handleOtpVerification = (e) => {
    e.preventDefault();

    if (otp !== "1234") {
      alert("❌ Invalid OTP. Demo OTP is 1234.");
      return;
    }

    setPin("");
    setPage("pin");
  };

  // UPI PIN
  const handlePinVerification = (e) => {
    e.preventDefault();

    if (pin !== "2580") {
      alert("❌ Invalid UPI PIN. Demo PIN is 2580.");
      return;
    }

    const paymentAmount = Number(amount);

    // FRAUD CHECK
    if (paymentAmount >= 5000) {
      setRisk("HIGH");

      alert(
        "⚠️ UPI PIN Verified, but transaction is HIGH RISK and has been blocked."
      );

      setPage("fraud");
      return;
    }

    setRisk("LOW");

    const newTransaction = {
      receiver: receiver,
      amount: paymentAmount,
      status: "Successful",
    };

    setTransactions([newTransaction, ...transactions]);

    alert("✅ OTP + UPI PIN Verified! Payment Successful.");

    setReceiver("");
    setAmount("");
    setOtp("");
    setPin("");

    setPage("transactions");
  };

  // LOGIN PAGE
  if (page === "login") {
    return (
      <div className="app">
        <div className="login-card">
          <div className="logo">🛡️</div>

          <h1>GuardPay</h1>

          <p className="tagline">
            Smart Digital Payment with Multi-Level Security
          </p>

          <h2>Welcome Back</h2>

          <p className="subtitle">
            Login to your secure account
          </p>

          <form onSubmit={handleLogin}>
            <label>Mobile Number</label>

            <input
              type="tel"
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              maxLength="10"
              onChange={(e) => setMobile(e.target.value)}
            />

            <label>Password</label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button type="submit">
              Login Securely
            </button>
          </form>

          <p className="register">
            Don't have an account?{" "}
            <span onClick={() => setPage("register")}>
              Register
            </span>
          </p>

          <div className="security">
            🔐 OTP Verification • 🛡️ Fraud Detection
          </div>
        </div>
      </div>
    );
  }

  // REGISTER PAGE
  if (page === "register") {
    return (
      <div className="app">
        <div className="login-card">
          <div className="logo">🛡️</div>

          <h1>GuardPay</h1>

          <p className="tagline">
            Create your secure digital payment account
          </p>

          <h2>Create Account</h2>

          <form onSubmit={handleRegister}>
            <label>Full Name</label>

            <input
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <label>Mobile Number</label>

            <input
              type="tel"
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              maxLength="10"
              onChange={(e) => setMobile(e.target.value)}
            />

            <label>Email</label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label>Password</label>

            <input
              type="password"
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button type="submit">
              Create GuardPay Account
            </button>
          </form>

          <p className="register">
            Already have an account?{" "}
            <span onClick={() => setPage("login")}>
              Login
            </span>
          </p>
        </div>
      </div>
    );
  }

  // DASHBOARD
  if (page === "dashboard") {
    return (
      <div className="dashboard">
        <header>
          <div>
            <h1>🛡️ GuardPay</h1>
            <p>Smart Digital Payment Security</p>
          </div>

          <button onClick={() => setPage("login")}>
            Logout
          </button>
        </header>

        <div className="welcome">
          <h2>Welcome to GuardPay 👋</h2>

          <p>
            Secure and intelligent digital payment system
          </p>
        </div>

        <div className="cards">
          <div className="card">
            <h3>💰 Available Balance</h3>
            <h2>₹25,000</h2>
            <p>Demo Wallet Balance</p>
          </div>

          <div className="card">
            <h3>🛡️ Security Status</h3>
            <h2>Protected</h2>
            <p>Multi-Level Security Active</p>
          </div>

          <div className="card">
            <h3>🚨 Fraud Detection</h3>
            <h2>Active</h2>
            <p>Transaction risk monitoring</p>
          </div>
        </div>

        <div className="menu">
          <button onClick={() => setPage("payment")}>
            💳 Send Money
          </button>

          <button onClick={() => setPage("fraud")}>
            🛡️ Fraud Detection
          </button>

          <button onClick={() => setPage("transactions")}>
            📜 Transaction History
          </button>
        </div>
      </div>
    );
  }

  // PAYMENT PAGE
  if (page === "payment") {
    return (
      <div className="dashboard">
        <header>
          <h1>💳 Send Money</h1>

          <button onClick={() => setPage("dashboard")}>
            Dashboard
          </button>
        </header>

        <div className="payment-card">
          <h2>UPI Payment</h2>

          <label>Receiver UPI ID</label>

          <input
            type="text"
            placeholder="example@upi"
            value={receiver}
            onChange={(e) => setReceiver(e.target.value)}
          />

          <label>Amount</label>

          <input
            type="number"
            placeholder="Enter amount in ₹"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <div className="security-box">
            🔐 Multi-Level Security
            <br />
            ✓ UPI Verification
            <br />
            ✓ OTP Verification
            <br />
            ✓ UPI PIN Verification
            <br />
            ✓ Transaction Risk Analysis
            <br />
            ✓ Fraud Detection
          </div>

          <button onClick={handlePayment}>
            Continue Secure Payment
          </button>
        </div>
      </div>
    );
  }

  // OTP PAGE
  if (page === "otp") {
    return (
      <div className="app">
        <div className="login-card">
          <div className="logo">🔐</div>

          <h1>OTP Verification</h1>

          <p className="tagline">
            Verify your transaction securely
          </p>

          <h2>Enter OTP</h2>

          <p className="subtitle">
            Demo OTP: <strong>1234</strong>
          </p>

          <form onSubmit={handleOtpVerification}>
            <label>One-Time Password</label>

            <input
              type="text"
              placeholder="Enter 4-digit OTP"
              value={otp}
              maxLength="4"
              onChange={(e) => setOtp(e.target.value)}
            />

            <button type="submit">
              Verify OTP
            </button>
          </form>

          <div className="security">
            🛡️ OTP Verification
            <br />
            🔍 Transaction Risk Analysis
          </div>

          <p
            className="register"
            onClick={() => setPage("payment")}
          >
            ← Back to Payment
          </p>
        </div>
      </div>
    );
  }

  // UPI PIN PAGE
  if (page === "pin") {
    return (
      <div className="app">
        <div className="login-card">
          <div className="logo">🔑</div>

          <h1>UPI PIN Verification</h1>

          <p className="tagline">
            Enter your PIN to authorize the payment
          </p>

          <h2>Enter UPI PIN</h2>

          <p className="subtitle">
            Demo PIN: <strong>2580</strong>
          </p>

          <form onSubmit={handlePinVerification}>
            <label>UPI PIN</label>

            <input
              type="password"
              placeholder="Enter 4-digit UPI PIN"
              value={pin}
              maxLength="4"
              onChange={(e) => setPin(e.target.value)}
            />

            <button type="submit">
              Verify PIN & Pay
            </button>
          </form>

          <div className="security">
            🔐 OTP Verified
            <br />
            🔑 UPI PIN Verification
            <br />
            🛡️ Fraud Detection
          </div>
        </div>
      </div>
    );
  }

  // FRAUD DETECTION PAGE
  if (page === "fraud") {
    return (
      <div className="dashboard">
        <header>
          <h1>🛡️ Fraud Detection</h1>

          <button onClick={() => setPage("dashboard")}>
            Dashboard
          </button>
        </header>

        <div className="fraud-card">
          <h2>Transaction Security Monitor</h2>

          <p>
            GuardPay analyses transaction details to identify
            suspicious transactions.
          </p>

          <div className="risk">
            <h3>Current Risk Status</h3>

            <h1>
              {risk ? risk : "NO TRANSACTION"}
            </h1>
          </div>

          <p>
            🟢 LOW RISK → Transaction can proceed
            <br />
            🔴 HIGH RISK → Transaction is blocked
          </p>
        </div>
      </div>
    );
  }

  // TRANSACTION HISTORY
  if (page === "transactions") {
    return (
      <div className="dashboard">
        <header>
          <h1>📜 Transaction History</h1>

          <button onClick={() => setPage("dashboard")}>
            Dashboard
          </button>
        </header>

        <div className="transaction-card">
          {transactions.length === 0 ? (
            <p>No transactions yet.</p>
          ) : (
            transactions.map((transaction, index) => (
              <div
                className="transaction"
                key={index}
              >
                <div>
                  <strong>
                    {transaction.receiver}
                  </strong>

                  <p>UPI Payment</p>
                </div>

                <div>
                  <strong>
                    ₹{transaction.amount}
                  </strong>

                  <p>
                    ✅ {transaction.status}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return null;
}

export default App;