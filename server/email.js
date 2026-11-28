import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export async function sendVerificationCode(email, code) {
    await transporter.sendMail({
        from: `"Bruin Sports" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Bruin Sports verification code',
        text: `Your verification code is ${code}. It expires in 15 minutes.`,
    });
}