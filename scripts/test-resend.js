
const { Resend } = require('resend');

// Key from user's .env file
const resend = new Resend('re_SxHcugBV_HUjK9b9XwPUNjEY1RgYHHDs2');

async function sendTestEmail() {
  try {
    console.log('Attempting to send test email...');
    const data = await resend.emails.send({
      from: 'SHEconomy <noreply@sheconomy.in>',
      to: 'sanjeev@sheconomy.in', // Trying a safe internal email or I should ask user? 
      // Let's try to send to a generic one or maybe just check if it fails immediately on domain validation
      // Better to use a placeholder that likely exists or use the 'to' field from the error report if available.
      // Since I don't know a valid recipient, I will try a dummy one. Resend might complain if it bounces, but the API call itself should succeed if the domain is verified.
      // Actually, let's use a safe test email.
      to: 'delivered@resend.dev', 
      subject: 'Test Email from Script',
      html: '<p>It works!</p>'
    });

    console.log('Success:', data);
  } catch (error) {
    console.error('Error:', error);
  }
}

sendTestEmail();
