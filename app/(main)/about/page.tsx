export default function AboutPage() {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto text-[var(--color-text)] min-h-screen">
        <h1 className="text-3xl font-serif font-bold mb-6 text-[var(--color-gold)]">About Parley</h1>
        <div className="space-y-4 text-[var(--color-text-muted)] leading-relaxed">
          <p>Welcome to Parley, the ultimate platform for real-time, one-on-one debates. We believe that healthy discourse is the cornerstone of a functioning society.</p>
          <p>Parley allows users to pick a topic, choose a side (Pro or Con), and engage in live text-based debates with opponents from around the world. Once the debate concludes, our advanced AI Judge analyzes the arguments based on logic, rebuttal, and clarity to declare a winner.</p>
          <p>Whether you want to test your rhetoric skills, settle a friendly argument, or practice for a real-world debate, Parley provides the arena.</p>
        </div>
      </div>
    )
  }