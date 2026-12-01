export default function ContactPage() {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto text-[var(--color-text)] min-h-screen">
        <h1 className="text-3xl font-serif font-bold mb-6 text-[var(--color-gold)]">Contact Us</h1>
        <div className="space-y-4 text-[var(--color-text-muted)] leading-relaxed">
          <p>We'd love to hear from you! Whether you have feedback, a bug report, or a business inquiry, feel free to reach out.</p>
          <p>You can also use the "Support / Complaints" section on your Profile page to submit issues directly to our admin team.</p>
          <p className="font-bold mt-4 text-[var(--color-text)]">Email Support:</p>
          <p>itachisama089@gmail.com <em>(Replace this with your actual email address)</em></p>
        </div>
      </div>
    )
  }