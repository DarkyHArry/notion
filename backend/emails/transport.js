const nodemailer = require("nodemailer");

const transport = process.env.MAIL_HOST
  ? nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: process.env.MAIL_PORT,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    })
  : {
      sendMail: async (message) => {
        console.log(`[local email preview] to=${message.to} subject=${message.subject}`);
        console.log(message.html);
        return { accepted: [message.to], messageId: "local-email-preview" };
      },
    };

module.exports = transport;
