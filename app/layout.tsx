import type {Metadata} from 'next';
import './globals.css';
export const metadata: Metadata={title:'Rafi Studio — Kado Digital',description:'Kado digital personal untuk momen spesialmu.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
