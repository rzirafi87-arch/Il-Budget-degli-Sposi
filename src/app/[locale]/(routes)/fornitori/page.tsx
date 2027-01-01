"use client";

import { CatalogDataAttribution, CatalogMap } from "@/components/catalog/CatalogMap";
import ContributionPanel from "@/components/catalog/ContributionPanel";
import { CurrentPosition, NearMeButton } from "@/components/catalog/NearMeButton";
import { AppButton } from "@/components/ui/AppButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import type { CatalogSearchResult, CatalogSort } from "@/lib/catalogSearch";
import { getBrowserClient } from "@/lib/supabaseBrowser";
import { CheckCircle2, Heart, Search, Store } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type Saved = { id:string; supplier_id:string; status:string; favorite:boolean; planning_state?:string };
type Pagination = { page:number; pageSize:number; total:number; totalPages:number };
// Values as stored in suppliers.category (the search compares them case-insensitively).
// The open-data ones come from the OpenStreetMap load; the event-service ones from the
// community form (catalogContributions SUPPLIER_TYPES), so they fill up as suppliers are added.
const categories = [
  "catering","pastry","florist","photographer","decor","atelier",
  "bus_ncc","audio_lights","security","stage","portable_toilets","entertainers","kosher_catering",
  "Beauty & Benessere","Location & Catering","Sposa","Foto & Video","Fiori & Decor","Gioiellerie","Inviti & Stationery","Trasporti","Sposo","Musica & Intrattenimento","Viaggio di nozze","Ricevimento Location","Bomboniere & Regali","Fiorai","Musica Ricevimento","Fotografi","fiori",
];

export default function SuppliersPage() {
  const t = useTranslations("catalogSearch");
  const ui = useTranslations("milestone8.suppliers");
  const planningT = useTranslations("branch49Planning");
  const [items,setItems]=useState<CatalogSearchResult[]>([]), [saved,setSaved]=useState<Saved[]>([]);
  const [q,setQ]=useState(""), [category,setCategory]=useState(""), [verification,setVerification]=useState("");
  const [city,setCity]=useState(""), [province,setProvince]=useState(""), [region,setRegion]=useState("");
  const [position,setPosition]=useState<CurrentPosition|null>(null), [radius,setRadius]=useState("50");
  const [sort,setSort]=useState<CatalogSort>("RELEVANCE"), [page,setPage]=useState(1);
  const [pagination,setPagination]=useState<Pagination>({page:1,pageSize:12,total:0,totalPages:1});
  const [loading,setLoading]=useState(true), [selectedId,setSelectedId]=useState<string|null>(null), [mapMode,setMapMode]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [pendingId,setPendingId]=useState<string|null>(null);

  async function load(next=page, currentPosition=position, requestedSort=sort) {
    setLoading(true); setError(null);
    const p=new URLSearchParams({entityType:"supplier",page:String(next),pageSize:"12",sort:currentPosition&&requestedSort==="NEAREST"?"NEAREST":requestedSort});
    if(q)p.set("q",q); if(category)p.set("category",category); if(verification)p.set("verification",verification);
    if(city)p.set("city",city); if(province)p.set("province",province); if(region)p.set("region",region);
    if(currentPosition){p.set("latitude",String(currentPosition.latitude));p.set("longitude",String(currentPosition.longitude));p.set("radius",radius);}
    try { const response=await fetch(`/api/catalog/search?${p}`,{cache:"no-store"});
      const body=await response.json(); if(!response.ok) throw new Error(ui("loadError"));
      setItems(body.results||[]); setPagination(body.pagination||{page:next,pageSize:12,total:0,totalPages:1}); setPage(next);
      const shareable=new URLSearchParams(p); shareable.delete("latitude");shareable.delete("longitude");shareable.delete("radius");shareable.delete("entityType");shareable.delete("pageSize"); window.history.replaceState(null,"",`?${shareable}`);
    } catch { setError(ui("loadError")); } finally { setLoading(false); }
  }

  useEffect(()=>{ async function initial(){
    const params=new URLSearchParams(window.location.search); setQ(params.get("q")||"");setCategory(params.get("category")||"");setCity(params.get("city")||"");setProvince(params.get("province")||"");setRegion(params.get("region")||"");setVerification(params.get("verification")||"");
    const initialParams=new URLSearchParams(params); initialParams.set("entityType","supplier"); initialParams.set("pageSize","12");
    const publicRequest=fetch(`/api/catalog/search?${initialParams}`).then(r=>r.json());
    const {data}=await getBrowserClient().auth.getSession(); const jwt=data.session?.access_token;
    const privateRequest=jwt?fetch("/api/my/suppliers",{headers:{authorization:`Bearer ${jwt}`}}).then(r=>r.ok?r.json():null):Promise.resolve(null);
    const [catalog,privateData]=await Promise.all([publicRequest,privateRequest]);setItems(catalog.results||[]);setPagination(catalog.pagination||{page:1,pageSize:12,total:0,totalPages:1});setPage(Number(params.get("page"))||1);setSaved(privateData?.savedSuppliers||[]);setLoading(false);
  } void initial(); },[]);

  function submit(e:FormEvent){e.preventDefault();void load(1);}
  function located(next:CurrentPosition){setPosition(next);setSort("NEAREST");void load(1,next,"NEAREST");}
  const savedBy=(id:string)=>saved.find(s=>s.supplier_id===id);
  async function toggle(id:string){setError(null);const current=savedBy(id);const {data}=await getBrowserClient().auth.getSession();const token=data.session?.access_token;if(!token){setError(ui("authRequired"));return;}const r=await fetch(current?`/api/my/suppliers?resource_id=${current.id}`:"/api/my/suppliers",{method:current?"DELETE":"POST",headers:{"content-type":"application/json",authorization:`Bearer ${token}`},body:current?undefined:JSON.stringify({supplier_id:id})});if(r.ok){if(current)setSaved(v=>v.filter(s=>s.id!==current.id));else{const j=await r.json();setSaved(v=>[...v,j.savedSupplier]);}}else setError(ui("saveError"));}
  async function toggleSelection(id:string){const current=savedBy(id);if(!current)return;setPendingId(id);setError(null);try{const {data}=await getBrowserClient().auth.getSession();const token=data.session?.access_token;if(!token){setError(ui("authRequired"));return;}const status=current.status==="SELECTED"?"SAVED":"SELECTED";const response=await fetch("/api/my/suppliers",{method:"PATCH",headers:{"content-type":"application/json",authorization:`Bearer ${token}`},body:JSON.stringify({resource_id:current.id,status})});if(!response.ok){setError(planningT("supplier.updateError"));return;}const body=await response.json();setSaved(value=>value.map(item=>item.id===current.id?body.savedSupplier:item));}finally{setPendingId(null);}}
  const selectedCount=saved.filter(item=>item.status==="SELECTED").length;

  return <section className="space-y-6"><PageHeader eyebrow={ui("eyebrow")} title={ui("title")} description={ui("description")} icon={<Store size={24} aria-hidden/>}/>
    <ContributionPanel entityType="supplier" initialData={{ city, province, region }} />
    <form onSubmit={submit} className="app-card app-card--md grid gap-3 lg:grid-cols-4">
      <label className="lg:col-span-2"><span className="sr-only">{ui("search")}</span><input className="app-input w-full" value={q} onChange={e=>setQ(e.target.value)} placeholder={ui("searchPlaceholder")}/></label>
      <select className="app-select" value={category} onChange={e=>setCategory(e.target.value)} aria-label={ui("category")}><option value="">{ui("allCategories")}</option>{categories.map(c=><option key={c} value={c}>{ui.has(`categories.${c}`) ? ui(`categories.${c}`) : c.replaceAll("_"," ")}</option>)}</select>
      <select className="app-select" value={verification} onChange={e=>setVerification(e.target.value)} aria-label={t("verification")}><option value="">{t("all")}</option><option>VERIFIED</option><option>PROBABLE</option><option>TO_CHECK</option></select>
      <input className="app-input" value={city} onChange={e=>setCity(e.target.value)} placeholder={ui("city")} aria-label={ui("city")}/>
      <input className="app-input" value={province} onChange={e=>setProvince(e.target.value)} placeholder={t("province")} aria-label={t("province")}/>
      <input className="app-input" value={region} onChange={e=>setRegion(e.target.value)} placeholder={t("region")} aria-label={t("region")}/>
      <select className="app-select" value={sort} onChange={e=>setSort(e.target.value as CatalogSort)} aria-label={t("sort")}><option value="RELEVANCE">{t("relevance")}</option><option value="VERIFIED_FIRST">{t("verifiedFirst")}</option><option value="NAME_ASC">{t("name")}</option>{position?<option value="NEAREST">{t("nearest")}</option>:null}</select>
      <div className="flex flex-wrap gap-2 lg:col-span-4"><NearMeButton onPosition={located} label={t("nearMe")} unavailableLabel={t("positionUnavailable")}/>{position?<label className="flex items-center gap-2 text-sm">{t("radius")}<select className="app-select" value={radius} onChange={e=>setRadius(e.target.value)}><option value="10">10 km</option><option value="25">25 km</option><option value="50">50 km</option><option value="100">100 km</option></select></label>:null}<AppButton type="submit"><Search size={16} aria-hidden/> {ui("search")}</AppButton></div>
    </form>
    {error?<p role="alert" className="text-sm text-red-700">{error}</p>:null}
    <p className="app-card app-card--sm text-sm" aria-live="polite">{selectedCount>0?planningT("supplier.selectedCount",{count:selectedCount}):planningT("supplier.undecided")}</p>
    {items.some(i=>i.latitude!==null)?<div className="flex gap-2 md:hidden"><AppButton variant={!mapMode?"primary":"outline"} onClick={()=>setMapMode(false)}>{t("list")}</AppButton><AppButton variant={mapMode?"primary":"outline"} onClick={()=>setMapMode(true)}>{t("map")}</AppButton></div>:null}
    {mapMode?<CatalogMap results={items} selectedId={selectedId} onSelect={setSelectedId}/>:null}
    <div className="hidden md:block"><CatalogMap results={items} selectedId={selectedId} onSelect={setSelectedId}/></div>
    <CatalogDataAttribution/>
    {!mapMode?(loading?<p aria-live="polite">{ui("loading")}</p>:items.length===0?<EmptyState icon={<Search/>} title={ui("emptyTitle")} description={ui("emptyDescription")}/>:<ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{items.map(s=>{const current=savedBy(s.id);const selected=current?.status==="SELECTED";return <li id={`catalog-${s.id}`} key={s.id} onClick={()=>setSelectedId(s.id)} className={`app-card app-card--md ${selectedId===s.id?"ring-2 ring-[#8d3f63]":""}`}><div className="flex justify-between gap-3"><div><h2 className="font-semibold text-lg">{s.name}</h2>{s.details?.sponsored===true&&<span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900" title={t("sponsoredHint")}>{t("sponsored")}</span>}{s.category&&<p className="text-sm capitalize">{ui.has(`categories.${s.category}`) ? ui(`categories.${s.category}`) : s.category.replaceAll("_"," ")}</p>}</div><button onClick={e=>{e.stopPropagation();void toggle(s.id)}} aria-label={current?ui("removeSaved"):ui("saveSupplier")} className={current?"text-red-600":"text-gray-500"}><Heart fill={current?"currentColor":"none"}/></button></div><p className="mt-2 text-sm text-gray-600">{[s.city,s.province,s.region].filter(Boolean).join(", ")}</p><p className="mt-2 text-xs font-semibold">{ui(`verification.${s.verificationStatus}`)}</p>{s.distanceKm!==null?<p className="text-sm">{t("distance",{distance:s.distanceKm})}</p>:position?<p className="text-sm text-gray-500">{t("distanceUnavailable")}</p>:null}<div className="mt-3 flex flex-wrap items-center gap-2"><Link className="text-sm underline" href={`fornitori/${s.id}`}>{ui("details")}</Link>{current?<AppButton variant={selected?"primary":"outline"} size="sm" disabled={pendingId===s.id} onClick={e=>{e.stopPropagation();void toggleSelection(s.id)}}><CheckCircle2 size={16} aria-hidden />{selected?planningT("supplier.unselect"):planningT("supplier.select")}</AppButton>:<span className="text-xs text-muted-fg">{planningT("supplier.saveFirst")}</span>}</div></li>})}</ul>):null}
    <nav className="flex items-center justify-center gap-3" aria-label={ui("pagination")}><AppButton variant="outline" disabled={page<=1} onClick={()=>void load(page-1)}>{ui("previous")}</AppButton><span>{ui("page",{page,total:pagination.totalPages})}</span><AppButton variant="outline" disabled={page>=pagination.totalPages} onClick={()=>void load(page+1)}>{ui("next")}</AppButton></nav>
  </section>;
}
