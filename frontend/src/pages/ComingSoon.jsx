export default function ComingSoon({ title }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">This screen is coming in the next step.</p>
    </div>
  );
}