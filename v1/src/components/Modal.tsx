import {ReactNode} from "react";
export default function Modal({children,w=420,onClose}:{children:ReactNode;w?:number;onClose?:()=>void}){
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-3" onMouseDown={e=>e.target===e.currentTarget&&onClose?.()}>
    <div className="max-h-[92vh] overflow-auto rounded-2xl bg-white p-5 md:p-6" style={{width:`min(${w}px,100%)`}}>{children}</div></div>;
}
