import{s as i,E as o,x as e,X as x,q as m}from"./index-D6czJ2ia.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=i("Paperclip",[["path",{d:"M13.234 20.252 21 12.3",key:"1cbrk9"}],["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 0 2.828 2 2 0 0 0 2.828 0l8.414-8.586a4 4 0 0 0 0-5.656 4 4 0 0 0-5.656 0l-8.415 8.585a6 6 0 1 0 8.486 8.486",key:"1pkts6"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f=i("Upload",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"17 8 12 3 7 8",key:"t8dd8p"}],["line",{x1:"12",x2:"12",y1:"3",y2:"15",key:"widbto"}]]);function j({label:a,error:n,accept:d,onFileChange:u}){const s=o.useRef(null),[l,p]=o.useState(null);function r(t){p(t),u(t)}return e.jsxs("div",{className:"space-y-1.5",children:[a&&e.jsx("span",{className:"text-sm font-medium text-foreground",children:a}),e.jsxs("div",{className:m("flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm",n?"border-danger":"border-input"),children:[l?e.jsxs(e.Fragment,{children:[e.jsx(h,{className:"h-4 w-4 shrink-0 text-muted-foreground"}),e.jsx("span",{className:"min-w-0 flex-1 truncate",children:l.name}),e.jsx("button",{type:"button",onClick:()=>{r(null),s.current&&(s.current.value="")},"aria-label":"Remove file",className:"rounded p-0.5 text-muted-foreground hover:bg-muted",children:e.jsx(x,{className:"h-4 w-4"})})]}):e.jsxs("button",{type:"button",onClick:()=>{var t;return(t=s.current)==null?void 0:t.click()},className:"flex items-center gap-2 text-muted-foreground hover:text-foreground",children:[e.jsx(f,{className:"h-4 w-4"}),"Choose a file…"]}),e.jsx("input",{ref:s,type:"file",accept:d,className:"hidden",onChange:t=>{var c;return r(((c=t.target.files)==null?void 0:c[0])??null)}})]}),n&&e.jsx("p",{className:"text-xs text-danger",children:n})]})}export{j as F,f as U};
