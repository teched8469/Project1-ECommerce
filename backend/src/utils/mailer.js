// No email provider is configured yet, so reset links are printed in the backend terminal.
// To send real emails later, install `nodemailer` and send the message inside this function.
export async function sendPasswordResetEmail(user, link) {
  console.log(`\n📧 Password reset requested for ${user.email}\n   Link (valid 1 hour): ${link}\n`);
}
