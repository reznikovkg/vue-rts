import { isBuilding, isUnit, typeOf } from './entities.js'
import { containsPoint } from './map.js'
export const visionRadius = entity => typeOf(entity)?.visionRadius ?? (isBuilding(entity) ? 10 : 8)
export const cellKey = (x,y) => `${Math.floor(x)},${Math.floor(y)}`
export const pointVisible = (view,point) => !!view?.visible?.[cellKey(point.x,point.y)]
const footprintVisible = (view,entity) => {
  const half = (typeOf(entity)?.size ?? 0)/2
  for(let x=Math.floor(entity.x-half);x<=Math.floor(entity.x+half);x++) {
    for(let y=Math.floor(entity.y-half);y<=Math.floor(entity.y+half);y++) {
      if(view?.visible?.[cellKey(x,y)]) return true
    }
  }
  return false
}
export const canObserve = (view,entity,groupId) => entity.groupId === groupId || footprintVisible(view,entity)
const reveal = (map,visible,entity) => {
  const radius=visionRadius(entity)
  for(let x=Math.floor(entity.x-radius);x<=Math.floor(entity.x+radius);x++) {
    for(let y=Math.floor(entity.y-radius);y<=Math.floor(entity.y+radius);y++) {
      if(Math.hypot(x+.5-entity.x,y+.5-entity.y)<=radius && containsPoint(map,{x:x+.5,y:y+.5})) visible[cellKey(x,y)]=true
    }
  }
}
export const updateVisibility = (map,entities,groups,previous={}) => {
  const live=entities.filter(e=>e.hp>0), result={}
  for(const group of groups) {
    const old=previous[group.id], visible={}
    live.filter(e=>e.groupId===group.id && (isUnit(e)||isBuilding(e))).forEach(e=>reveal(map,visible,e))
    const explored={...old?.explored,...visible}, buildings={...old?.buildings}
    const view={visible,explored,buildings}
    // Старая запись очищается только если ее место снова наблюдается.
    for(const [id,oldBuilding] of Object.entries(buildings)) if(footprintVisible(view,oldBuilding)) delete buildings[id]
    live.filter(e=>isBuilding(e)&&e.groupId!==group.id&&canObserve(view,e,group.id)).forEach(e=>{
      // Снимок, а не ссылка на живой объект: новые изменения вне обзора не раскрываются.
      buildings[e.id]={...e}
    })
    result[group.id]=view
  }
  return result
}
export const rememberedBuildings = (view,entities,groupId) => {
  const visibleIds = new Set(entities.filter(e=>canObserve(view,e,groupId)).map(e=>e.id))
  return Object.values(view?.buildings ?? {}).filter(e=>!visibleIds.has(e.id))
}
// Два SVG path из горизонтальных отрезков — без тысяч отдельных DOM-элементов.
export const visibilityPaths = (map,view) => {
  let unknown='', remembered=''
  const {minX,minY,maxX,maxY}=map.bounds
  for(let y=Math.floor(minY);y<Math.ceil(maxY);y++) {
    let start=Math.floor(minX), last=null
    const flush = (end) => {
      if(last==='unknown') unknown+=`M${start} ${y}h${end-start}v1h-${end-start}Z`
      if(last==='remembered') remembered+=`M${start} ${y}h${end-start}v1h-${end-start}Z`
    }
    for(let x=start;x<Math.ceil(maxX);x++) {
      const key=cellKey(x,y)
      const status=!containsPoint(map,{x:x+.5,y:y+.5}) ? null : view?.visible?.[key] ? null : view?.explored?.[key] ? 'remembered' : 'unknown'
      if(status!==last) {flush(x);start=x;last=status}
    }
    flush(Math.ceil(maxX))
  }
  return {unknown,remembered}
}
