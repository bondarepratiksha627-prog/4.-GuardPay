import { useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";
const MONTHLY_TRANSACTION_LIMIT = 10000;

function App() {
  const [page, setPage] = useState("login");

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [parentAadhaar, setParentAadhaar] = useState("");

  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [registrationOtpStep, setRegistrationOtpStep] = useState(false);
  const [registrationOtp, setRegistrationOtp] = useState("");
  const [registrationDemoOtp, setRegistrationDemoOtp] = useState("");

  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [parentOtp, setParentOtp] = useState("");

  const [balance, setBalance] = useState(25000);
  const [transactions, setTransactions] = useState([]);

  const [transactionSearch, setTransactionSearch] = useState("");
  const [transactionFilter, setTransactionFilter] = useState("ALL");

  const [risk, setRisk] = useState(null);
  const [parentApprovalRequired, setParentApprovalRequired] =
    useState(false);

  // =========================================================
  // REGISTER - REQUEST PARENT OTP
  // =========================================================

  const handleRegister = async (e) => {
  e.preventDefault();

  const cleanMobile = mobile.replace(/\D/g, "");
  const cleanParentMobile = parentMobile.replace(/\D/g, "");
  const cleanAadhaar = aadhaar.replace(/\D/g, "");
  const cleanParentAadhaar = parentAadhaar.replace(/\D/g, "");

  if (
    !name.trim() ||
    !cleanMobile ||
    !email.trim() ||
    !password ||
    !cleanParentMobile ||
    !cleanAadhaar ||
    !cleanParentAadhaar
  ) {
    alert("Please fill all fields");
    return;
  }

  if (cleanMobile.length !== 10) {
    alert("Please enter valid 10 digit child mobile number");
    return;
  }

  if (cleanParentMobile.length !== 10) {
    alert("Please enter valid 10 digit parent mobile number");
    return;
  }

  if (cleanAadhaar.length !== 12) {
    alert("Please enter valid 12 digit child Aadhaar number");
    return;
  }

  if (cleanParentAadhaar.length !== 12) {
    alert("Please enter valid 12 digit parent Aadhaar number");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/register/request-parent-otp`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          mobile: cleanMobile,
          email: email.trim(),
          password,
          parentMobile: cleanParentMobile,
          aadhaar: cleanAadhaar,
          parentAadhaar: cleanParentAadhaar,
        }),
      }
    );

    const data = await response.json();

    console.log("REGISTER OTP RESPONSE:", data);

    if (!response.ok) {
      alert("❌ " + (data.message || "Registration failed"));
      return;
    }

    // Fixed Demo OTP
    const demoOtp = data.demoOtp || "123456";

    setMobile(cleanMobile);
    setParentMobile(cleanParentMobile);
    setAadhaar(cleanAadhaar);
    setParentAadhaar(cleanParentAadhaar);

    setRegistrationDemoOtp(demoOtp);
    setRegistrationOtp("");
    setRegistrationOtpStep(true);

    alert(
      "✅ Demo Parent OTP generated!\n\n" +
        "Demo OTP: " +
        demoOtp +
        "\n\nNo SMS was sent."
    );

  } catch (error) {
    console.error("REGISTER ERROR:", error);

    alert(
      "❌ Backend connection failed!\n\n" +
        "Make sure server.js is running."
    );
  }
};

  // =========================================================
  // VERIFY REGISTRATION OTP
  // =========================================================

  const handleVerifyRegistrationOtp = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(registrationOtp)) {
      alert("Please enter the six-digit Parent OTP");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/register/verify-parent-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mobile: mobile.replace(/\D/g, ""),
            otp: registrationOtp,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert("❌ " + data.message);
        return;
      }

      setAadhaarVerified(true);

      alert("✅ " + data.message);

      setName("");
      setMobile("");
      setEmail("");
      setPassword("");
      setParentMobile("");
      setAadhaar("");
      setParentAadhaar("");

      setRegistrationOtp("");
      setRegistrationDemoOtp("");
      setRegistrationOtpStep(false);

      setPage("login");
    } catch (error) {
      console.error(error);

      alert(
        "❌ Backend connection failed!\n\nMake sure server.js is running."
      );
    }
  };

  // =========================================================
  // LOGIN
  // =========================================================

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

      let dbBalance = null;

      if (data.user?.balance !== undefined) {
        dbBalance = Number(data.user.balance);
      } else if (data.balance !== undefined) {
        dbBalance = Number(data.balance);
      }

      if (Number.isFinite(dbBalance)) {
        setBalance(dbBalance);
      }

      alert("✅ " + data.message);

      try {
        const txResponse = await fetch(
          `${API_URL}/api/transactions/${mobile.replace(/\D/g, "")}`
        );

        const txData = await txResponse.json();

        if (
          txResponse.ok &&
          Array.isArray(txData.transactions)
        ) {
          setTransactions(
            txData.transactions.map((t) => ({
              id: t.id,
              receiver: t.receiver,
              amount: Number(t.amount),
              status: t.status,
              date: t.created_at,
              risk: t.risk,
            }))
          );
        }
      } catch (error) {
        console.warn("Transaction history could not be loaded");
      }

      setPage("dashboard");
    } catch (error) {
      console.error(error);
      alert("❌ Backend connection failed!");
    }
  };

  // =========================================================
  // PAYMENT
  // =========================================================

  const handlePayment = (e) => {
    e.preventDefault();

    if (!receiver || !amount) {
      alert("Please enter UPI ID and amount");
      return;
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    // MONTHLY ₹10,000 LIMIT

    const now = new Date();

    const monthlyUsed = transactions
      .filter((t) => {
        if (!t.date) return false;

        const d = new Date(t.date);

        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce(
        (sum, t) => sum + Number(t.amount || 0),
        0
      );

    const remainingMonthlyLimit =
      MONTHLY_TRANSACTION_LIMIT - monthlyUsed;

    if (paymentAmount > remainingMonthlyLimit) {
      alert(
        `❌ Monthly ₹10,000 limit exceeded!\n\n` +
          `Used: ₹${monthlyUsed.toLocaleString("en-IN")}\n` +
          `Remaining: ₹${Math.max(
            0,
            remainingMonthlyLimit
          ).toLocaleString("en-IN")}\n` +
          `Requested: ₹${paymentAmount.toLocaleString(
            "en-IN"
          )}`
      );

      return;
    }

    // BALANCE CHECK

    if (paymentAmount > balance) {
      alert(
        `❌ Insufficient Balance!\n\n` +
          `Available Balance: ₹${balance}\n` +
          `Payment Amount: ₹${paymentAmount}`
      );

      return;
    }

    // PARENT APPROVAL FOR ₹5000+

    if (paymentAmount >= 5000) {
      setParentApprovalRequired(true);
      setParentOtp("");
      setPage("parentApproval");
      return;
    }

    setParentApprovalRequired(false);
    setOtp("");
    setPage("otp");
  };

  // =========================================================
  // PARENT APPROVAL
  // =========================================================

  const handleParentApproval = (e) => {
    e.preventDefault();

    if (parentOtp !== "123456") {
      alert("❌ Invalid Parent OTP.\n\nDemo OTP: 123456");
      return;
    }

    alert("✅ Parent Approval Successful!");

    setOtp("");
    setPage("otp");
  };

  // =========================================================
  // PAYMENT OTP
  // =========================================================

  const handleOtpVerification = (e) => {
    e.preventDefault();

    if (otp !== "1234") {
      alert("❌ Invalid OTP.\n\nDemo OTP: 1234");
      return;
    }

    alert("✅ OTP Verification Successful!");

    setPin("");
    setPage("pin");
  };

  // =========================================================
  // UPI PIN
  // =========================================================

  const handlePinVerification = async (e) => {
    e.preventDefault();

    if (pin !== "2580") {
      alert("❌ Invalid UPI PIN.\n\nDemo PIN: 2580");
      return;
    }

    const paymentAmount = Number(amount);

    if (paymentAmount > balance) {
      alert("❌ Insufficient balance");
      return;
    }

    const paymentRisk =
      paymentAmount >= 5000
        ? "HIGH - Parent Approved"
        : "LOW";

    setRisk(paymentRisk);

    try {
      const response = await fetch(`${API_URL}/api/payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mobile: mobile.replace(/\D/g, ""),
          receiver: receiver.trim(),
          amount: paymentAmount,
          risk: paymentRisk,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(
          "❌ " +
            (data.message || "Payment failed")
        );

        return;
      }

      const newBalance = Number(
        data.remainingBalance
      );

      setBalance(
        Number.isFinite(newBalance)
          ? newBalance
          : balance - paymentAmount
      );

      const newTransaction = {
        id: Date.now(),
        receiver: receiver.trim(),
        amount: paymentAmount,
        status: "Successful",
        date: new Date().toISOString(),
        risk: paymentRisk,
      };

      setTransactions((old) => [
        newTransaction,
        ...old,
      ]);

      alert(
        `✅ Payment Successful!\n\n` +
          `Amount: ₹${paymentAmount}\n` +
          `Remaining Balance: ₹${data.remainingBalance}\n` +
          `Monthly Used: ₹${data.monthlyUsed}\n` +
          `Monthly Remaining: ₹${data.remainingMonthlyLimit}`
      );

      setReceiver("");
      setAmount("");
      setOtp("");
      setPin("");
      setParentOtp("");
      setParentApprovalRequired(false);

      setPage("transactions");
    } catch (error) {
      console.error(error);

      alert(
        "❌ Backend connection failed!\n\nPayment was not saved."
      );
    }
  };

  // =========================================================
  // HELPERS
  // =========================================================

  const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalSpent = transactions.reduce(
    (sum, t) => sum + Number(t.amount || 0),
    0
  );

  const currentMonthSpent = transactions
    .filter((t) => {
      if (!t.date) return false;

      const d = new Date(t.date);
      const now = new Date();

      return (
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    })
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  const filteredTransactions =
    transactions.filter((t) => {
      const search =
        `${t.receiver || ""} ${t.status || ""}`
          .toLowerCase();

      const matchesSearch =
        search.includes(
          transactionSearch
            .trim()
            .toLowerCase()
        );

      const matchesFilter =
        transactionFilter === "ALL" ||
        t.status === transactionFilter;

      return (
        matchesSearch &&
        matchesFilter
      );
    });

  // =========================================================
  // DASHBOARD SHELL
  // =========================================================

  const dashboardShell = (
    title,
    subtitle,
    content
  ) => (
    <div className="gp-app-shell">

      <aside className="gp-sidebar">

        <button
          className="gp-brand"
          onClick={() =>
            setPage("dashboard")
          }
        >
          <span className="gp-brand-mark">
            G
          </span>

          <span>
            <b>GuardPay</b>
            <small>SMART WALLET</small>
          </span>
        </button>

        <div className="gp-side-label">
          WORKSPACE
        </div>

        <nav className="gp-nav">

          <button
            className={`gp-nav-item ${
              page === "dashboard"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setPage("dashboard")
            }
          >
            ▦ Overview
          </button>

          <button
            className={`gp-nav-item ${
              page === "payment"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setPage("payment")
            }
          >
            ↗ Send money
          </button>

          <button
            className={`gp-nav-item ${
              page === "transactions"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setPage("transactions")
            }
          >
            ⇄ Transactions
          </button>

          <button
            className={`gp-nav-item ${
              page === "fraud"
                ? "active"
                : ""
            }`}
            onClick={() =>
              setPage("fraud")
            }
          >
            ◈ Fraud & security
          </button>

        </nav>

        <div className="gp-sidebar-bottom">

          <div className="gp-protect-icon">
            ♢
          </div>

          <b>Your money, protected.</b>

          <p>
            Multi-level security is enabled
            for your wallet.
          </p>

          <span className="gp-secure-pill">
            ● SYSTEM SECURE
          </span>

        </div>

        <button
          className="gp-logout"
          onClick={() => {
            setPage("login");
            setPassword("");
          }}
        >
          ↪ Log out
        </button>

      </aside>

      <main className="gp-main">

        <header className="gp-topbar">

          <div className="gp-breadcrumb">
            Workspace / <b>{title}</b>
          </div>

          <div className="gp-top-actions">

            <span className="gp-live">
              ● Secure session
            </span>

            <div className="gp-avatar">
              {name
                ? name.charAt(0).toUpperCase()
                : "U"}
            </div>

          </div>

        </header>

        <section className="gp-page-content">

          <div className="gp-page-heading">

            <div>

              <div className="gp-eyebrow">
                GUARDPAY WALLET
              </div>

              <h1>{title}</h1>

              <p>{subtitle}</p>

            </div>

            <span className="gp-encrypted">
              ♧ Protected by GuardPay
            </span>

          </div>

          {content}

        </section>

        <footer className="gp-footer">
          © 2026 GuardPay
          <span>
            Demo environment · Do not use
            real banking credentials
          </span>
        </footer>

      </main>

    </div>
  );

  // =========================================================
  // LOGIN
  // =========================================================

  if (page === "login") {
    return (
      <div className="gp-auth-page">

        <div className="gp-auth-art">

          <div className="gp-art-glow" />

          <div className="gp-art-brand">

            <span className="gp-brand-mark">
              G
            </span>

            <b>GuardPay</b>

          </div>

          <div className="gp-art-copy">

            <span className="gp-art-kicker">
              PAYMENTS, WITH PEACE OF MIND
            </span>

            <h1>
              Your money.
              <br />
              <em>Your control.</em>
            </h1>

            <p>
              Every payment backed by smart
              protection and the people who
              matter most.
            </p>

            <div className="gp-art-features">
              <span>
                ✓ Multi-level security
              </span>

              <span>
                ✓ Parent supervision
              </span>

              <span>
                ✓ Smart fraud checks
              </span>
            </div>

          </div>

          <div className="gp-art-orbit">

            <div className="gp-orbit-card">

              <span>◈</span>

              <div>
                <small>
                  GUARDPAY PROTECTION
                </small>

                <b>
                  Security active
                </b>
              </div>

              <i>✓</i>

            </div>

          </div>

          <div className="gp-art-footer">
            SMART DIGITAL PAYMENTS ·
            BUILT FOR TRUST
          </div>

        </div>

        <div className="gp-auth-side">

          <div className="gp-auth-form-wrap">

            <div className="gp-mobile-brand">

              <span className="gp-brand-mark">
                G
              </span>

              <b>GuardPay</b>

            </div>

            <div className="gp-auth-step">
              WELCOME BACK
            </div>

            <h2>
              Sign in to your wallet
            </h2>

            <p className="gp-auth-desc">
              Enter your details to access
              your secure dashboard.
            </p>

            <form
              onSubmit={handleLogin}
              className="gp-form"
            >

              <label>
                Mobile number
              </label>

              <div className="gp-input-wrap">

                <span>+91</span>

                <input
                  type="text"
                  placeholder="10-digit mobile number"
                  value={mobile}
                  maxLength="10"
                  onChange={(e) =>
                    setMobile(
                      e.target.value.replace(
                        /\D/g,
                        ""
                      )
                    )
                  }
                  required
                />

              </div>

              <label>
                Password
              </label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                required
              />

              <button
                className="gp-primary-btn"
                type="submit"
              >
                Sign in securely
                <span>→</span>
              </button>

            </form>

            <div className="gp-auth-switch">
              New to GuardPay?

              <button
                onClick={() => {
                  setRegistrationOtpStep(
                    false
                  );
                  setPage("register");
                }}
              >
                Create an account
              </button>

            </div>

            <div className="gp-auth-note">

              <span>♢</span>

              <div>
                <b>
                  Your security matters
                </b>

                <small>
                  OTP verification · Fraud
                  detection · Parent approval
                </small>
              </div>

            </div>

            <p className="gp-disclaimer">
              Demo project only. Do not enter
              real financial or identity
              information.
            </p>

          </div>

        </div>

      </div>
    );
  }

  // =========================================================
  // REGISTER
  // =========================================================

  if (page === "register") {
    return (
      <div className="gp-auth-page gp-register-page">

        <div className="gp-auth-art">

          <div className="gp-art-glow" />

          <div className="gp-art-brand">

            <span className="gp-brand-mark">
              G
            </span>

            <b>GuardPay</b>

          </div>

          <div className="gp-art-copy">

            <span className="gp-art-kicker">
              A SAFER WAY TO PAY
            </span>

            <h1>
              Security starts
              <br />
              with <em>trust.</em>
            </h1>

            <p>
              Create your wallet with parent
              supervision and layered payment
              verification.
            </p>

            <div className="gp-art-features">
              <span>
                ✓ Parent OTP verification
              </span>

              <span>
                ✓ Secure payment flow
              </span>

              <span>
                ✓ Demo identity check
              </span>

            </div>

          </div>

          <div className="gp-art-footer">
            SMART DIGITAL PAYMENTS ·
            BUILT FOR TRUST
          </div>

        </div>

        <div className="gp-auth-side gp-register-side">

          <div className="gp-auth-form-wrap">

            <div className="gp-mobile-brand">

              <span className="gp-brand-mark">
                G
              </span>

              <b>GuardPay</b>

            </div>

            <div className="gp-auth-step">
              GET STARTED
            </div>

            <h2>
              {registrationOtpStep
                ? "Verify parent approval"
                : "Create your account"}
            </h2>

            <p className="gp-auth-desc">
              {registrationOtpStep
                ? "Confirm the demo OTP to finish creating your wallet."
                : "A few details to set up your supervised wallet."}
            </p>

            {!registrationOtpStep ? (
              <form
                onSubmit={handleRegister}
                className="gp-form gp-register-form"
              >

                <label>
                  Child's full name
                </label>

                <input
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  required
                />

                <label>
                  Child's mobile number
                </label>

                <input
                  placeholder="10-digit mobile number"
                  value={mobile}
                  maxLength="10"
                  onChange={(e) =>
                    setMobile(
                      e.target.value.replace(
                        /\D/g,
                        ""
                      )
                    )
                  }
                  required
                />

                <label>
                  Email address
                </label>

                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  required
                />

                <label>
                  Create password
                </label>

                <input
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                />

                <label>
                  Parent's mobile number
                </label>

                <input
                  placeholder="Parent's 10-digit number"
                  value={parentMobile}
                  maxLength="10"
                  onChange={(e) =>
                    setParentMobile(
                      e.target.value.replace(
                        /\D/g,
                        ""
                      )
                    )
                  }
                  required
                />

                <label>
                  Your Aadhaar number
                  <span className="gp-demo-label">
                    DEMO ONLY
                  </span>
                </label>

                <input
                  placeholder="12-digit demo number"
                  value={aadhaar}
                  maxLength="12"
                  onChange={(e) =>
                    setAadhaar(
                      e.target.value.replace(
                        /\D/g,
                        ""
                      )
                    )
                  }
                  required
                />

                <label>
                  Parent's Aadhaar number
                  <span className="gp-demo-label">
                    DEMO ONLY
                  </span>
                </label>

                <input
                  placeholder="12-digit parent demo number"
                  value={parentAadhaar}
                  maxLength="12"
                  onChange={(e) =>
                    setParentAadhaar(
                      e.target.value.replace(
                        /\D/g,
                        ""
                      )
                    )
                  }
                  required
                />

                <button
                  className="gp-primary-btn"
                  type="submit"
                >
                  Continue to parent OTP
                  <span>→</span>
                </button>

              </form>
            ) : (
              <>
                <div className="gp-otp-summary">

                  <span>
                    Parent mobile
                  </span>

                  <b>
                    +91 {parentMobile}
                  </b>

                  <small>
                    Demo only — no SMS was sent.
                  </small>

                </div>

                <form
                  onSubmit={
                    handleVerifyRegistrationOtp
                  }
                  className="gp-form"
                >

                  <label>
                    6-digit parent OTP
                  </label>

                  <input
                    className="gp-otp-input"
                    inputMode="numeric"
                    placeholder="• • • • • •"
                    value={registrationOtp}
                    maxLength="6"
                    onChange={(e) =>
                      setRegistrationOtp(
                        e.target.value.replace(
                          /\D/g,
                          ""
                        )
                      )
                    }
                    required
                  />

                  <div className="gp-demo-otp">
                    Demo OTP{" "}
                    <b>
                      {registrationDemoOtp}
                    </b>
                  </div>

                  <button
                    className="gp-primary-btn"
                    type="submit"
                  >
                    Verify & create account
                    <span>→</span>
                  </button>

                  <button
                    className="gp-text-btn"
                    type="button"
                    onClick={() => {
                      setRegistrationOtpStep(
                        false
                      );
                      setRegistrationOtp("");
                      setRegistrationDemoOtp("");
                    }}
                  >
                    ← Back to registration
                  </button>

                </form>
              </>
            )}

            {aadhaarVerified && (
              <p className="gp-success">
                ✓ Demo identity verification
                successful
              </p>
            )}

            <div className="gp-auth-switch">
              Already registered?

              <button
                onClick={() =>
                  setPage("login")
                }
              >
                Sign in
              </button>

            </div>

            <p className="gp-disclaimer">
              Demo project only. Child Aadhaar,
              Parent Aadhaar and OTP are not
              verified by a real service.
            </p>

          </div>

        </div>

      </div>
    );
  }
    // =========================================================
  // DASHBOARD
  // =========================================================

  if (page === "dashboard") {
    return dashboardShell(
      "Overview",
      "A clear view of your balance, spending and security.",
      <>
        <div className="gp-stat-grid">

          <div className="gp-stat-card gp-balance-card">
            <div className="gp-stat-top">
              <span>AVAILABLE BALANCE</span>
              <span className="gp-stat-icon">₹</span>
            </div>

            <div className="gp-stat-value">
              ₹{money(balance)}
            </div>

            <div className="gp-stat-foot">
              <span className="gp-positive">
                ● Wallet active
              </span>
              <span>Updated now</span>
            </div>
          </div>

          <div className="gp-stat-card">
            <div className="gp-stat-top">
              <span>MONTHLY SPENDING</span>
              <span className="gp-stat-icon">↗</span>
            </div>

            <div className="gp-stat-value">
              ₹{money(currentMonthSpent)}
            </div>

            <div className="gp-limit-bar">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    (currentMonthSpent /
                      MONTHLY_TRANSACTION_LIMIT) *
                      100
                  )}%`,
                }}
              />
            </div>

            <div className="gp-stat-foot">
              <span>
                ₹{money(
                  Math.max(
                    0,
                    MONTHLY_TRANSACTION_LIMIT -
                      currentMonthSpent
                  )
                )} remaining
              </span>

              <span>
                / ₹10,000
              </span>
            </div>
          </div>

          <div className="gp-stat-card">
            <div className="gp-stat-top">
              <span>TRANSACTIONS</span>
              <span className="gp-stat-icon">⇄</span>
            </div>

            <div className="gp-stat-value">
              {transactions.length}
            </div>

            <div className="gp-stat-foot">
              <span>
                Total activity
              </span>

              <button
                className="gp-mini-link"
                onClick={() =>
                  setPage("transactions")
                }
              >
                View all →
              </button>
            </div>
          </div>

        </div>

        <div className="gp-dashboard-grid">

          <div className="gp-panel">

            <div className="gp-panel-head">
              <div>
                <span className="gp-panel-kicker">
                  QUICK ACTIONS
                </span>

                <h3>
                  What would you like to do?
                </h3>
              </div>
            </div>

            <div className="gp-quick-grid">

              <button
                className="gp-quick-card"
                onClick={() =>
                  setPage("payment")
                }
              >
                <span className="gp-quick-icon">
                  ↗
                </span>

                <b>Send money</b>

                <small>
                  Make a secure payment
                </small>

                <span className="gp-arrow">
                  →
                </span>
              </button>

              <button
                className="gp-quick-card"
                onClick={() =>
                  setPage("transactions")
                }
              >
                <span className="gp-quick-icon">
                  ⇄
                </span>

                <b>Transactions</b>

                <small>
                  View payment history
                </small>

                <span className="gp-arrow">
                  →
                </span>
              </button>

              <button
                className="gp-quick-card"
                onClick={() =>
                  setPage("fraud")
                }
              >
                <span className="gp-quick-icon">
                  ◈
                </span>

                <b>Security center</b>

                <small>
                  Check fraud protection
                </small>

                <span className="gp-arrow">
                  →
                </span>
              </button>

            </div>

          </div>

          <div className="gp-panel gp-security-panel">

            <div className="gp-panel-head">

              <div>
                <span className="gp-panel-kicker">
                  SECURITY STATUS
                </span>

                <h3>
                  Your wallet is protected
                </h3>
              </div>

              <span className="gp-status-dot">
                ●
              </span>

            </div>

            <div className="gp-security-list">

              <div className="gp-security-row">
                <span className="gp-security-check">
                  ✓
                </span>

                <div>
                  <b>
                    Parent approval
                  </b>

                  <small>
                    Required for ₹5,000+
                  </small>
                </div>

                <strong>
                  Active
                </strong>
              </div>

              <div className="gp-security-row">
                <span className="gp-security-check">
                  ✓
                </span>

                <div>
                  <b>
                    OTP verification
                  </b>

                  <small>
                    Enabled for payments
                  </small>
                </div>

                <strong>
                  Active
                </strong>
              </div>

              <div className="gp-security-row">
                <span className="gp-security-check">
                  ✓
                </span>

                <div>
                  <b>
                    Fraud detection
                  </b>

                  <small>
                    Smart risk monitoring
                  </small>
                </div>

                <strong>
                  Active
                </strong>
              </div>

              <div className="gp-security-row">
                <span className="gp-security-check">
                  ✓
                </span>

                <div>
                  <b>
                    Monthly limit
                  </b>

                  <small>
                    ₹10,000 spending protection
                  </small>
                </div>

                <strong>
                  Active
                </strong>
              </div>

            </div>

          </div>

        </div>

        <div className="gp-panel">

          <div className="gp-panel-head">

            <div>
              <span className="gp-panel-kicker">
                RECENT ACTIVITY
              </span>

              <h3>
                Latest transactions
              </h3>
            </div>

            <button
              className="gp-outline-btn"
              onClick={() =>
                setPage("transactions")
              }
            >
              View all
            </button>

          </div>

          {transactions.length === 0 ? (
            <div className="gp-empty-state">
              <div className="gp-empty-icon">
                ⇄
              </div>

              <h4>
                No transactions yet
              </h4>

              <p>
                Your successful payments will
                appear here.
              </p>
            </div>
          ) : (
            <div className="gp-activity-list">

              {transactions
                .slice(0, 5)
                .map((t) => (
                  <div
                    className="gp-activity-row"
                    key={t.id}
                  >

                    <div className="gp-activity-icon">
                      ↗
                    </div>

                    <div className="gp-activity-info">
                      <b>
                        {t.receiver}
                      </b>

                      <small>
                        {formatDate(t.date)}
                      </small>
                    </div>

                    <div className="gp-activity-risk">
                      <span
                        className={
                          t.risk?.includes("HIGH")
                            ? "gp-risk-high"
                            : "gp-risk-low"
                        }
                      >
                        {t.risk || "LOW"}
                      </span>
                    </div>

                    <div className="gp-activity-amount">
                      - ₹{money(t.amount)}
                    </div>

                    <div className="gp-success-status">
                      ✓ Successful
                    </div>

                  </div>
                ))}

            </div>
          )}

        </div>
      </>
    );
  }

  // =========================================================
  // PAYMENT PAGE
  // =========================================================

  if (page === "payment") {
    return dashboardShell(
      "Send money",
      "Make a secure payment with GuardPay's multi-level verification.",
      <div className="gp-payment-layout">

        <div className="gp-panel gp-payment-panel">

          <div className="gp-panel-head">

            <div>
              <span className="gp-panel-kicker">
                SECURE PAYMENT
              </span>

              <h3>
                Send money
              </h3>

              <p className="gp-panel-desc">
                Payments above ₹5,000 require
                parent approval.
              </p>
            </div>

            <span className="gp-payment-shield">
              ♢
            </span>

          </div>

          <form
            onSubmit={handlePayment}
            className="gp-payment-form"
          >

            <label>
              Receiver / UPI ID
            </label>

            <div className="gp-large-input">

              <span>↗</span>

              <input
                type="text"
                placeholder="example@upi"
                value={receiver}
                onChange={(e) =>
                  setReceiver(e.target.value)
                }
                required
              />

            </div>

            <label>
              Amount
            </label>

            <div className="gp-large-input gp-amount-input">

              <span>₹</span>

              <input
                type="number"
                min="1"
                max="10000"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value)
                }
                required
              />

            </div>

            <div className="gp-payment-info-grid">

              <div>
                <small>
                  AVAILABLE BALANCE
                </small>

                <b>
                  ₹{money(balance)}
                </b>
              </div>

              <div>
                <small>
                  MONTHLY LIMIT
                </small>

                <b>
                  ₹10,000
                </b>
              </div>

              <div>
                <small>
                  THIS MONTH
                </small>

                <b>
                  ₹{money(currentMonthSpent)}
                </b>
              </div>

            </div>

            <div className="gp-payment-security-note">

              <span>♢</span>

              <div>
                <b>
                  Multi-level verification
                </b>

                <p>
                  Every payment uses OTP
                  verification. Payments of
                  ₹5,000 or more also need
                  Parent Approval.
                </p>
              </div>

            </div>

            <button
              type="submit"
              className="gp-primary-btn gp-pay-btn"
            >
              Continue securely
              <span>→</span>
            </button>

          </form>

        </div>

        <div className="gp-payment-side">

          <div className="gp-panel">

            <span className="gp-panel-kicker">
              PAYMENT FLOW
            </span>

            <h3>
              Protected at every step
            </h3>

            <div className="gp-flow">

              <div className="gp-flow-step active">
                <span>1</span>

                <div>
                  <b>
                    Payment details
                  </b>

                  <small>
                    Receiver and amount
                  </small>
                </div>
              </div>

              <div className="gp-flow-line" />

              <div className="gp-flow-step">
                <span>2</span>

                <div>
                  <b>
                    Parent approval
                  </b>

                  <small>
                    Required for ₹5,000+
                  </small>
                </div>
              </div>

              <div className="gp-flow-line" />

              <div className="gp-flow-step">
                <span>3</span>

                <div>
                  <b>
                    OTP verification
                  </b>

                  <small>
                    Confirm your payment
                  </small>
                </div>
              </div>

              <div className="gp-flow-line" />

              <div className="gp-flow-step">
                <span>4</span>

                <div>
                  <b>
                    UPI PIN
                  </b>

                  <small>
                    Final authorization
                  </small>
                </div>
              </div>

            </div>

          </div>

          <div className="gp-limit-card">

            <div className="gp-limit-card-top">
              <span>
                MONTHLY PROTECTION
              </span>

              <b>
                ₹10K
              </b>
            </div>

            <div className="gp-limit-progress">

              <div
                style={{
                  width: `${Math.min(
                    100,
                    (currentMonthSpent /
                      MONTHLY_TRANSACTION_LIMIT) *
                      100
                  )}%`,
                }}
              />

            </div>

            <p>
              ₹{money(currentMonthSpent)} used of
              ₹10,000
            </p>

          </div>

        </div>

      </div>
    );
  }

  // =========================================================
  // PARENT APPROVAL
  // =========================================================

  if (page === "parentApproval") {
    return dashboardShell(
      "Parent approval",
      "A parent approval is required before this payment can continue.",
      <div className="gp-verification-layout">

        <div className="gp-panel gp-verification-card">

          <div className="gp-verification-icon">
            ♢
          </div>

          <span className="gp-panel-kicker">
            PARENT SECURITY
          </span>

          <h2>
            Parent approval required
          </h2>

          <p>
            This payment is ₹5,000 or more.
            Enter the six-digit demo Parent
            OTP to continue.
          </p>

          <div className="gp-approval-amount">

            <small>
              PAYMENT AMOUNT
            </small>

            <strong>
              ₹{money(amount)}
            </strong>

            <span>
              To {receiver}
            </span>

          </div>

          <form
            onSubmit={handleParentApproval}
            className="gp-verification-form"
          >

            <label>
              6-digit parent OTP
            </label>

            <input
              className="gp-big-otp"
              type="text"
              inputMode="numeric"
              placeholder="• • • • • •"
              value={parentOtp}
              maxLength="6"
              onChange={(e) =>
                setParentOtp(
                  e.target.value.replace(
                    /\D/g,
                    ""
                  )
                )
              }
              required
            />

            <div className="gp-demo-box">

              <span>
                DEMO PARENT OTP
              </span>

              <b>
                123456
              </b>

            </div>

            <button
              type="submit"
              className="gp-primary-btn"
            >
              Approve payment
              <span>→</span>
            </button>

            <button
              type="button"
              className="gp-text-btn"
              onClick={() => {
                setParentOtp("");
                setPage("payment");
              }}
            >
              ← Cancel payment
            </button>

          </form>

        </div>

        <div className="gp-verification-side">

          <div className="gp-panel">

            <span className="gp-panel-kicker">
              WHY IS THIS REQUIRED?
            </span>

            <h3>
              Extra protection for large
              payments
            </h3>

            <p className="gp-panel-desc">
              GuardPay uses parent approval
              as an additional security layer
              for higher-value transactions.
            </p>

            <div className="gp-protection-points">

              <div>
                <span>✓</span>
                <b>
                  Payment threshold
                </b>
                <small>
                  ₹5,000 and above
                </small>
              </div>

              <div>
                <span>✓</span>
                <b>
                  Six-digit OTP
                </b>
                <small>
                  Demo verification
                </small>
              </div>

              <div>
                <span>✓</span>
                <b>
                  Next security layer
                </b>
                <small>
                  Payment OTP + UPI PIN
                </small>
              </div>

            </div>

          </div>

        </div>

      </div>
    );
  }

  // =========================================================
  // PAYMENT OTP PAGE
  // =========================================================

  if (page === "otp") {
    return dashboardShell(
      "OTP verification",
      "Confirm the payment with your one-time password.",
      <div className="gp-verification-layout">

        <div className="gp-panel gp-verification-card">

          <div className="gp-verification-icon">
            #
          </div>

          <span className="gp-panel-kicker">
            PAYMENT VERIFICATION
          </span>

          <h2>
            Enter payment OTP
          </h2>

          <p>
            Enter the demo OTP below to
            continue to the final payment
            authorization.
          </p>

          <div className="gp-approval-amount">

            <small>
              PAYMENT AMOUNT
            </small>

            <strong>
              ₹{money(amount)}
            </strong>

            <span>
              To {receiver}
            </span>

          </div>

          <form
            onSubmit={handleOtpVerification}
            className="gp-verification-form"
          >

            <label>
              4-digit OTP
            </label>

            <input
              className="gp-big-otp"
              type="text"
              inputMode="numeric"
              placeholder="• • • •"
              value={otp}
              maxLength="4"
              onChange={(e) =>
                setOtp(
                  e.target.value.replace(
                    /\D/g,
                    ""
                  )
                )
              }
              required
            />

            <div className="gp-demo-box">

              <span>
                DEMO PAYMENT OTP
              </span>

              <b>
                1234
              </b>

            </div>

            <button
              type="submit"
              className="gp-primary-btn"
            >
              Verify OTP
              <span>→</span>
            </button>

            <button
              type="button"
              className="gp-text-btn"
              onClick={() => {
                setOtp("");
                setPage(
                  parentApprovalRequired
                    ? "parentApproval"
                    : "payment"
                );
              }}
            >
              ← Go back
            </button>

          </form>

        </div>

        <div className="gp-verification-side">

          <div className="gp-panel">

            <span className="gp-panel-kicker">
              SECURITY LAYERS
            </span>

            <h3>
              One more check before PIN
            </h3>

            <div className="gp-security-timeline">

              <div className="done">
                <span>✓</span>
                <div>
                  <b>
                    Payment details
                  </b>
                  <small>
                    Completed
                  </small>
                </div>
              </div>

              {parentApprovalRequired && (
                <div className="done">
                  <span>✓</span>
                  <div>
                    <b>
                      Parent approval
                    </b>
                    <small>
                      Approved
                    </small>
                  </div>
                </div>
              )}

              <div className="current">
                <span>3</span>
                <div>
                  <b>
                    Payment OTP
                  </b>
                  <small>
                    Current step
                  </small>
                </div>
              </div>

              <div>
                <span>4</span>
                <div>
                  <b>
                    UPI PIN
                  </b>
                  <small>
                    Final step
                  </small>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    );
  }

  // =========================================================
  // UPI PIN PAGE
  // =========================================================

  if (page === "pin") {
    return dashboardShell(
      "UPI PIN",
      "Enter your demo PIN to authorize the payment.",
      <div className="gp-verification-layout">

        <div className="gp-panel gp-verification-card">

          <div className="gp-verification-icon">
            ●
          </div>

          <span className="gp-panel-kicker">
            FINAL AUTHORIZATION
          </span>

          <h2>
            Enter UPI PIN
          </h2>

          <p>
            This is the final security step
            before your payment is processed.
          </p>

          <div className="gp-approval-amount">

            <small>
              PAYMENT AMOUNT
            </small>

            <strong>
              ₹{money(amount)}
            </strong>

            <span>
              To {receiver}
            </span>

          </div>

          <form
            onSubmit={handlePinVerification}
            className="gp-verification-form"
          >

            <label>
              4-digit UPI PIN
            </label>

            <input
              className="gp-big-otp"
              type="password"
              inputMode="numeric"
              placeholder="• • • •"
              value={pin}
              maxLength="4"
              onChange={(e) =>
                setPin(
                  e.target.value.replace(
                    /\D/g,
                    ""
                  )
                )
              }
              required
            />

            <div className="gp-demo-box">

              <span>
                DEMO UPI PIN
              </span>

              <b>
                2580
              </b>

            </div>

            <button
              type="submit"
              className="gp-primary-btn"
            >
              Authorize payment
              <span>→</span>
            </button>

            <button
              type="button"
              className="gp-text-btn"
              onClick={() => {
                setPin("");
                setPage("otp");
              }}
            >
              ← Back to OTP
            </button>

          </form>

        </div>

        <div className="gp-verification-side">

          <div className="gp-panel">

            <span className="gp-panel-kicker">
              PAYMENT SECURITY
            </span>

            <h3>
              Final authorization
            </h3>

            <p className="gp-panel-desc">
              Your payment has passed the
              previous security checks.
            </p>

            <div className="gp-final-checks">

              <div>
                <span>✓</span>
                Parent approval
              </div>

              <div>
                <span>✓</span>
                Payment OTP
              </div>

              <div className="active">
                <span>●</span>
                UPI PIN
              </div>

            </div>

          </div>

        </div>

      </div>
    );
  }
    // =========================================================
  // FRAUD DETECTION
  // =========================================================

  if (page === "fraud") {
    return dashboardShell(
      "Fraud & security",
      "Understand how GuardPay evaluates demo payment risk.",
      <>
        <div className="gp-risk-banner">

          <div className="gp-risk-symbol">
            ◈
          </div>

          <div>

            <span className="gp-auth-step">
              PAYMENT MONITORING
            </span>

            <h2>
              {risk ||
                "Protection is active"}
            </h2>

            <p>
              {risk === "LOW"
                ? "The latest payment was marked low risk."
                : risk ===
                  "HIGH - Parent Approved"
                ? "High-value payment was flagged and parent approval was completed."
                : "Risk checks are ready for your next payment."}
            </p>

          </div>

          <span className="gp-risk-badge">
            ● DEMO ACTIVE
          </span>

        </div>

        <div className="gp-security-grid">

          <div className="gp-security-tile">

            <span>01</span>

            <h3>
              Amount monitoring
            </h3>

            <p>
              Payments of ₹5,000 or more
              trigger Parent Approval.
            </p>

          </div>

          <div className="gp-security-tile">

            <span>02</span>

            <h3>
              OTP verification
            </h3>

            <p>
              OTP verification protects
              the payment flow.
            </p>

          </div>

          <div className="gp-security-tile">

            <span>03</span>

            <h3>
              UPI PIN check
            </h3>

            <p>
              Final PIN confirmation is
              required before saving payment.
            </p>

          </div>

        </div>

        <div className="gp-demo-warning">
          This is a college project
          demonstration. OTPs and security
          rules are demo values.
        </div>

        <button
          className="gp-primary-btn gp-inline-btn"
          onClick={() =>
            setPage("payment")
          }
        >
          Start a demo payment →
        </button>

      </>
    );
  }

  // =========================================================
  // TRANSACTIONS
  // =========================================================

  if (page === "transactions") {
    return dashboardShell(
      "Transactions",
      "Review and search your recent wallet activity.",
      <>
        <div className="gp-trans-summary">

          <div>
            <span>
              TOTAL TRANSACTIONS
            </span>

            <b>
              {transactions.length}
            </b>
          </div>

          <div>
            <span>
              TOTAL AMOUNT SENT
            </span>

            <b>
              ₹{money(totalSpent)}
            </b>
          </div>

          <div>
            <span>
              WALLET BALANCE
            </span>

            <b>
              ₹{money(balance)}
            </b>
          </div>

        </div>

        <div className="gp-table-panel">

          <div className="gp-table-heading">

            <div>
              <h2>
                Payment history
              </h2>

              <p>
                Your MySQL saved transactions
              </p>
            </div>

            <button
              className="gp-outline-btn"
              onClick={() =>
                setPage("payment")
              }
            >
              + New payment
            </button>

          </div>

          {transactions.length === 0 ? (
            <div className="gp-empty-state">

              <h3>
                No transactions yet
              </h3>

              <p>
                Complete a demo payment and
                it will appear here.
              </p>

              <button
                className="gp-primary-btn gp-inline-btn"
                onClick={() =>
                  setPage("payment")
                }
              >
                Make first payment →
              </button>

            </div>
          ) : (
            <>

              <div className="gp-search-row">

                <input
                  placeholder="Search recipient or status..."
                  value={transactionSearch}
                  onChange={(e) =>
                    setTransactionSearch(
                      e.target.value
                    )
                  }
                />

                <select
                  value={transactionFilter}
                  onChange={(e) =>
                    setTransactionFilter(
                      e.target.value
                    )
                  }
                >
                  <option value="ALL">
                    All statuses
                  </option>

                  <option value="Successful">
                    Successful
                  </option>
                </select>

              </div>

              {filteredTransactions.length ===
              0 ? (
                <div className="gp-empty-state">

                  <h3>
                    No matching transactions
                  </h3>

                  <button
                    className="gp-text-btn"
                    onClick={() => {
                      setTransactionSearch(
                        ""
                      );

                      setTransactionFilter(
                        "ALL"
                      );
                    }}
                  >
                    Clear filters
                  </button>

                </div>
              ) : (
                <div className="gp-table-scroll">

                  <table className="gp-table">

                    <thead>

                      <tr>

                        <th>
                          RECIPIENT
                        </th>

                        <th>
                          DATE & TIME
                        </th>

                        <th>
                          AMOUNT
                        </th>

                        <th>
                          STATUS
                        </th>

                      </tr>

                    </thead>

                    <tbody>

                      {filteredTransactions.map(
                        (t, index) => (
                          <tr
                            key={
                              t.id ||
                              `${t.receiver}-${index}`
                            }
                          >

                            <td>

                              <b>
                                {t.receiver}
                              </b>

                              <small>
                                UPI payment
                              </small>

                            </td>

                            <td>
                              {formatDate(
                                t.date
                              )}
                            </td>

                            <td className="gp-amount-out">

                              −₹
                              {money(
                                t.amount
                              )}

                            </td>

                            <td>

                              <span className="gp-status">

                                ● {t.status}

                              </span>

                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>
              )}

            </>
          )}

        </div>

      </>
    );
  }

  return null;
}

export default App;