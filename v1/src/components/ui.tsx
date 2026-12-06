import type {ComponentProps} from "react";
export const cx=(...a:(string|false|undefined|null)[])=>a.filter(Boolean).join(" ");
const V={primary:"bg-brand text-white font-bold",gray:"bg-zinc-300 text-zinc-800",light:"bg-white text-zinc-800 border border-line",red:"bg-danger text-white",
  blue:"bg-blue-600 text-white",dark:"bg-slate-600 text-white",link:"bg-transparent text-brand font-semibold",teal:"bg-teal-600/80 text-white"};
export const Btn=({v="primary",sm,className,...p}:ComponentProps<"button">&{v?:keyof typeof V;sm?:boolean})=>
  <button type="button" {...p} className={cx("whitespace-nowrap rounded-md",sm?"px-3 py-1 text-xs":"px-4 py-2",V[v],className)}/>;
export const Card=({className,...p}:ComponentProps<"div">)=><div {...p} className={cx("overflow-x-auto rounded-2xl border border-line bg-white p-4",className)}/>;
export const Inp=({soft,className,...p}:ComponentProps<"input">&{soft?:boolean})=>
  <input {...p} className={cx("w-full max-w-full rounded-md border bg-white px-2.5 py-2 text-start",soft?"border-line":"border-zinc-700",className)}/>;
export const Sel=({soft,className,...p}:ComponentProps<"select">&{soft?:boolean})=>
  <select {...p} className={cx("w-full max-w-full rounded-md border bg-white px-2.5 py-2 text-start",soft?"border-line":"border-zinc-700",className)}/>;
export const Lbl=({className,...p}:ComponentProps<"label">)=><label {...p} className={cx("mb-1 block text-xs text-zinc-500",className)}/>;
export const Tbl=({className,...p}:ComponentProps<"table">)=><div className="overflow-x-auto"><table {...p} className={cx("w-full border-collapse",className)}/></div>;
export const Th=({className,...p}:ComponentProps<"th">)=><th {...p} className={cx("whitespace-nowrap px-2 py-2 text-start text-xs font-normal text-zinc-500",className)}/>;
export const Td=({className,...p}:ComponentProps<"td">)=><td {...p} className={cx("whitespace-nowrap border-t border-line px-2 py-2.5 text-start",className)}/>;
export const PageHead=({title,sub,children}:{title:string;sub?:string;children?:React.ReactNode})=>
  <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-lg font-bold md:text-2xl">{title}</h1>{sub&&<p className="mt-1 text-xs text-zinc-500">{sub}</p>}</div>{children}</div>;
