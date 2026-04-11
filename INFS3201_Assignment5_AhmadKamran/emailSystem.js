/**
 * emailSystem.js
 * Interface for sending emails.
 */

/**
 * Generic email sender
 */
function sendEmail(to, subject, body) {
  console.log("----------------------------------------");
  console.log(`To:      ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:    ${body}`);
  console.log("----------------------------------------");
}

/**
 * Send 2FA Code
 */
function send2FACode(to, code) {
  sendEmail(to, "Your 2FA Code", "Your code is: " + code);
}

/**
 * Suspicious activity alert
 */
function sendSuspiciousActivity(to) {
  sendEmail(
    to,
    "Suspicious Activity",
    "Multiple failed login attempts detected."
  );
}

/**
 * Account locked notification
 */
function sendAccountLocked(to) {
  sendEmail(
    to,
    "Account Locked",
    "Your account has been locked due to too many failed attempts."
  );
}

module.exports = {
  sendEmail,
  send2FACode,
  sendSuspiciousActivity,
  sendAccountLocked
};