const releasesUrl = "https://github.com/nosibbiswas22/SyncFit-app/releases";

const features = [
  ["Discover roles", "Search flexible, remote, hybrid, and on-site opportunities."],
  ["Stay organized", "Save interesting jobs and follow every application in one place."],
  ["Make connections", "Create a profile and share opportunities with the SyncFit community."],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8faf8] text-slate-950">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="#" className="flex items-center gap-3" aria-label="SyncFit home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-lg font-bold text-white">S</span>
          <span className="text-xl font-bold tracking-tight">SyncFit</span>
        </a>
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <a className="hidden transition hover:text-emerald-800 sm:inline" href="#features">Features</a>
          <a className="rounded-full bg-slate-950 px-5 py-3 text-white transition hover:bg-emerald-800" href={releasesUrl} target="_blank" rel="noreferrer">
            Get the app
          </a>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-32 lg:pt-20">
        <div>
          <p className="mb-6 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
            Your next opportunity starts here
          </p>
          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Find work that fits <span className="text-emerald-700">your life.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Explore opportunities, keep track of applications, and connect with
            the right people, all from one simple desktop app.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a className="inline-flex items-center gap-3 rounded-full bg-emerald-700 px-6 py-4 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-emerald-800" href={releasesUrl} target="_blank" rel="noreferrer">
              Download for Windows
            </a>
            <span className="text-sm text-slate-500">Free to download - Windows 10/11</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-emerald-100/70 blur-2xl" aria-hidden="true" />
          <div className="relative rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/10 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <p className="text-sm font-medium text-slate-500">Your dashboard</p>
                <h2 className="mt-1 text-xl font-bold">Find your next role</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">SyncFit</span>
            </div>
            {[
              ["Product Designer", "Northstar Studio - Remote", "Full-time", ["Design", "Flexible"]],
              ["Junior Developer", "BrightPath - Hybrid", "Internship", ["Java", "Learning"]],
            ].map(([title, company, type, tags]) => (
              <article key={title} className="mt-5 rounded-2xl border border-slate-100 bg-[#fbfcfb] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-slate-500">{company}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">{type}</span>
                </div>
                <div className="mt-4 flex gap-2">
                  {tags.map((tag) => <span key={tag} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">{tag}</span>)}
                </div>
              </article>
            ))}
            <p className="mt-5 rounded-xl bg-slate-950 px-4 py-3 text-sm text-white">
              Keep your applications organized
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Make your next move</p>
          <h2 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Everything you need to move forward.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map(([title, description], index) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-[#fbfcfb] p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-800">{`0${index + 1}`}</span>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 leading-7 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
        <p>SyncFit. Find your fit.</p>
        <a className="font-medium text-slate-700 transition hover:text-emerald-800" href="https://github.com/nosibbiswas22/SyncFit-app" target="_blank" rel="noreferrer">
          View project on GitHub
        </a>
      </footer>
    </main>
  );
}
