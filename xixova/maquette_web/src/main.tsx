import {lazy,Suspense,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Navigate,Route,Routes,useLocation} from 'react-router-dom';
import {MarketingLanding} from './marketing/MarketingLanding';import {PrivacyPage} from './marketing/PrivacyPage';
import {demoUrl,legacyDemoTarget} from './routing/demoQuery';
const DemoApp=lazy(()=>import('./demo/DemoApp'));
const HouseGardenApp=lazy(()=>import('./house-garden/HouseGardenApp'));
function Loading({label='Carregando…'}:{label?:string}){return <main className="route-loading" aria-live="polite">{label}</main>}
function Home(){const {search}=useLocation();const target=legacyDemoTarget(search);return target?<Navigate to={target} replace/>:<MarketingLanding/>}
function DemoRoute(){const {search}=useLocation(),target=demoUrl(search);return target!==`/demo${search}`?<Navigate to={target} replace/>:<Suspense fallback={<Loading label="Abrindo a experiência 3D…"/>}><DemoApp/></Suspense>}
function NotFound(){return <main className="route-not-found"><p>404</p><h1>Página não encontrada</h1><p>O endereço informado não existe ou foi alterado.</p><div><a href="/">Voltar ao início</a><a href="/demo">Abrir demonstração</a></div></main>}
const seo={home:{title:'Promoven | Experiências imobiliárias interativas',description:'Apresente empreendimentos em 3D, conecte disponibilidade e ajude seus clientes a encontrar a unidade ideal com a Promoven.'},demo:{title:'Demonstração 3D | Promoven',description:'Explore uma demonstração 3D da plataforma imobiliária Promoven.'},houseGarden:{title:'House Garden | Demonstração Promoven',description:'Um hub demonstrativo de links para conhecer o House Garden no Canto do Forte.'},privacy:{title:'Política de Privacidade | Promoven',description:'Entenda como a Promoven trata dados para contato comercial.'}};
function Seo(){const {pathname}=useLocation();const page=pathname==='/demo'?seo.demo:pathname==='/demo/house-garden'?seo.houseGarden:pathname==='/privacidade'?seo.privacy:seo.home;useEffect(()=>{document.title=page.title;const description=document.querySelector('meta[name="description"]');description?.setAttribute('content',page.description);const robots=document.querySelector('meta[name="robots"]');if(robots)robots.setAttribute('content','index,follow')},[page,pathname]);return null}
function App(){return <BrowserRouter><Seo/><Routes>
  <Route path="/" element={<Home/>}/>
  <Route path="/demo" element={<DemoRoute/>}/>
  <Route path="/demo/house-garden" element={<Suspense fallback={<Loading label="Abrindo House Garden…"/>}><HouseGardenApp/></Suspense>}/>
  <Route path="/privacidade" element={<PrivacyPage/>}/>
  <Route path="*" element={<NotFound/>}/>
</Routes></BrowserRouter>}
createRoot(document.getElementById('root')!).render(<App/>);
