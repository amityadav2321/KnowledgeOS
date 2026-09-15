import re
from itertools import combinations
from pathlib import Path
from app.services.conflict_detector import compare_versions


def normalize_document_title(value: str) -> str:
    name = Path(str(value or "")).stem
    name = re.sub(r"\bv?\d+(?:\.\d+)*\b", " ", name, flags=re.IGNORECASE)
    name = re.sub(r"[_-]+", " ", name)
    name = re.sub(r"[^a-zA-Z0-9 ]+", " ", name)
    return re.sub(r"\s+", " ", name).strip().lower()


def version_key(value: str) -> tuple[int, ...]:
    match = re.search(r"(\d+(?:\.\d+)*)", str(value or ""))
    return tuple(int(part) for part in match.group(1).split(".")) if match else (0,)


def find_document_alerts(documents: list[dict]) -> list[dict]:
    alerts=[]
    by_id={}
    by_name={}
    for doc in documents:
        department=doc.get("department")
        filename=str(doc.get("source_file") or "").lower()
        title=normalize_document_title(doc.get("title") or doc.get("source_file"))
        if filename: by_name.setdefault((department,filename),[]).append(doc)
        if doc.get("document_id"): by_id.setdefault((str(doc["document_id"]).lower(),department),[]).append(doc)
        if title: by_name.setdefault((department,f"title:{title}"),[]).append(doc)
    for (department,name),items in by_name.items():
        if len(items)<2: continue
        if name.startswith("title:"):
            ids={str(x.get("document_id")) for x in items if x.get("document_id")}
            if len(ids)>1:
                alerts.append({"type":"similar_document_name","severity":"warning","department":department,"title":items[0].get("title") or items[0].get("source_file"),"message":"Multiple documents share the same normalized name but have different document IDs. Verify that they are intentionally separate.","files":[x.get("source_file") for x in items],"document_ids":sorted(ids)})
        else:
            alerts.append({"type":"duplicate_filename","severity":"warning","department":department,"title":items[0].get("title") or items[0].get("source_file"),"message":"Multiple copies use the same filename in this department.","files":[x.get("source_file") for x in items]})
    for (_,department),items in by_id.items():
        items=sorted(items,key=lambda x:version_key(x.get("version")),reverse=True)
        active=[x for x in items if str(x.get("status","")).lower()=="active"]
        if len(items)>1:
            alerts.append({"type":"multiple_versions","severity":"warning","department":department,"document_id":items[0].get("document_id"),"title":items[0].get("title") or items[0].get("source_file"),"message":f"{len(items)} versions are present: {', '.join(str(x.get('version') or 'Unknown') for x in items)}.","versions":[str(x.get("version") or "Unknown") for x in items],"files":[x.get("source_file") for x in items]})
        if len(active)>1:
            alerts.append({"type":"multiple_active_versions","severity":"critical","department":department,"document_id":items[0].get("document_id"),"title":items[0].get("title") or items[0].get("source_file"),"message":"Multiple versions are marked Active. Review which version should govern retrieval.","versions":[str(x.get("version") or "Unknown") for x in active],"files":[x.get("source_file") for x in active]})
        for first,second in combinations(items,2):
            comparison=compare_versions(first,second)
            if comparison.get("content_changed"):
                alerts.append({"type":"content_conflict","severity":"warning","department":department,"document_id":items[0].get("document_id"),"title":items[0].get("title") or items[0].get("source_file"),"message":f"Content differs between versions {comparison.get('version_1')} and {comparison.get('version_2')}; review the change.","versions":[comparison.get("version_1"),comparison.get("version_2")],"similarity":comparison.get("similarity"),"files":[first.get("source_file"),second.get("source_file")]})
    return alerts
