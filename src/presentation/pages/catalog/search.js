import { bindSuggestionRequests, renderSuggestionResults } from '../../components/catalog-suggestions.js';
import { groupSuggestionRows, prepareSuggestions } from '../../view-models/search-suggestions.js';
import { apiVehicleUrl, compatibilitySearchText, searchCompatibilityCells } from '../../view-models/compatibility.js';
import { createCatalogSearchField } from '../../components/catalog-search-field.js';

export function mountSearch({catalogData,applicabilityData,model,searchService,config,sourceMode}) {
  const form=document.querySelector('#catalog-search-form');
  const input=document.querySelector('#catalog-search-input');
  const placeholder=document.querySelector('.search-input-placeholder');
  const contextualPlaceholder=document.querySelector('.search-input-ghost');
  const modeTags=[...document.querySelectorAll('[data-search-mode]')];
  const suggestions=document.querySelector('#search-suggestions');
  const detailModal=document.querySelector('#compat-dialog');
  if(!form||!input||!placeholder||!contextualPlaceholder||!modeTags.length||!suggestions||!detailModal)return;

  const initialSearchParams=new URLSearchParams(window.location.search);
  const isMenuSearch = window.parent !== window && initialSearchParams.get('embed') === 'menu';
  const sendMenuMessage = (type, payload = {}) => {
    const origin = location.protocol === 'file:' ? '*' : location.origin;
    window.parent.postMessage({ type, ...payload }, origin);
  };
  if (isMenuSearch) {
    document.body.classList.add('catalog-search-in-menu');
    const searchStage = form.closest('.search-stage');
    const updateMenuHeight = () => {
      sendMenuMessage('mk-menu-search-size', {
        height: Math.ceil(searchStage.getBoundingClientRect().height),
        dialogOpen: Boolean(document.querySelector('dialog[open]'))
      });
    };
    new ResizeObserver(updateMenuHeight).observe(searchStage);
    new MutationObserver(updateMenuHeight).observe(document.body, {
      subtree: true, attributes: true, attributeFilter: ['open']
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]') &&
          (event.target !== input || !input.value)) {
        sendMenuMessage('mk-menu-search-close');
      }
    }, { capture: true });
  }
  if (!isMenuSearch) {
    const catalogUrl = new URL('catalog-groups.third.html', window.location.href);
    catalogUrl.search = initialSearchParams.toString();
    window.location.replace(catalogUrl.href);
    return;
  }
  const initialSearchMode=['part','machine','engine'].includes(initialSearchParams.get('mode'))?initialSearchParams.get('mode'):'part';
  let searchMode=initialSearchMode;
  const hasExplicitSearchMode=['part','machine','engine'].includes(initialSearchParams.get('mode'));
  let searchModeLocked=hasExplicitSearchMode;




  const setSearchMode=mode=>{
    searchMode=mode;
    modeTags.forEach(tag=>{
      const isActive=tag.dataset.searchMode===searchMode;
      tag.classList.toggle('is-active',isActive);
      tag.setAttribute('aria-selected',String(isActive));
      tag.tabIndex=isActive?0:-1;
    });
  };

  const { localCatalogProducts,localProductsBySku,machineSuggestionRows,machineBrands,machineModelsByBrand,getMachineBrandLabel,getMachineConfigurations,getLocalProductSuggestion,getCatalogGroupByPrefix,detectSearchMode } = model;
  const { placeholderValuesByMode, partSuggestionRows, compatLabels } = config;
  const apiCatalog = sourceMode === 'api';
  const displayCompatibilityRow = row => searchCompatibilityCells(row, model.bodyStyleFromModel);
  const russianBrandAliases = new Map(config.russianBrandAliases);
  let selectedMachineBrand='';
  let selectedMachineModel='';
  let visibleMachineConfigurations=[];
  const getPlaceholderValues=()=>placeholderValuesByMode[searchMode]||placeholderValuesByMode.part;
  let catalogSuggestionValues=[];
  let catalogSuggestionItems=[];
  let catalogSuggestionCount=0;
  let suggestionLoading=false;
  let suggestionError=null;
  let suggestionLoadingStartedAt=0;
  let suggestionLoadingToken=0;
  const createSearchFieldMotion = options => createCatalogSearchField(options, { embedded: true });
  const mainSearchMotion=createSearchFieldMotion({
    field:input,
    container:form,
    placeholderNode:placeholder,
    ghostNode:contextualPlaceholder,
    getAnimatedValues:getPlaceholderValues,
    getGhostMatch:value=>{
      const normalizedValue=value.toLocaleUpperCase('ru');
      const sourceValues=searchMode==='engine'
        ? (apiCatalog ? catalogSuggestionValues : model.getEngineSuggestionItems(value).map(item=>String(item.value||'')))
        : apiCatalog||value.length>=3?catalogSuggestionValues:getPlaceholderValues();
      return !apiCatalog&&normalizedValue==='77A2'
        ? '77A2281'
        : sourceValues.find(example=>{
          const normalizedExample=example.toLocaleUpperCase('ru');
          return value.length>=(searchMode==='engine'?1:2)&&normalizedExample.startsWith(normalizedValue)&&example.length>value.length;
        })||'';
    }
  });
  const updateContextualPlaceholder=()=>mainSearchMotion.updateGhost();
  const stopAnimation=()=>mainSearchMotion.stop();
  const resetAnimation=()=>mainSearchMotion.reset();
  const syncState=()=>mainSearchMotion.sync();

  const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
  const compatQuery=document.querySelector('#compat-query');
  const compatModal=detailModal.querySelector('.compat-modal');
  const compatTop=compatModal?.querySelector('.compat-top');
  const compatQueryPlaceholder=document.querySelector('#compat-query-placeholder');
  const compatQueryGhost=document.querySelector('#compat-query-ghost');
  const compatBody=document.querySelector('#compat-table-body');
  const compatEmpty=document.querySelector('#compat-empty');
  const compatResults=document.querySelector('#compat-results');
  const compatScrollContainer=compatModal;
  const compatTableWrap=document.querySelector('#compat-table-wrap');
  const compatSummary=document.querySelector('#compat-summary');
  const compatViewToggle=document.querySelector('#compat-view-toggle');
  const compatFitCount=document.querySelector('#compat-fit-count');
  const compatSearch=document.querySelector('.compat-search');
  const initialProductHeader=new URLSearchParams(window.location.search).get('header')!=='classic';
  let activeHeaderVariant=initialProductHeader?'product':'classic';
  const classicHeader=document.querySelector('.compat-header--classic');
  const productHeader=document.querySelector('.compat-header--product');
  const headerSwitchButtons=[...document.querySelectorAll('[data-compat-header]')];
  if(classicHeader)classicHeader.hidden=initialProductHeader;
  if(productHeader)productHeader.hidden=!initialProductHeader;
  const compatPhoto=document.querySelector('#compat-photo');
  const compatPhotoFrame=compatPhoto?.closest('.compat-photo-frame');
  const compatHeadingCopy=document.querySelector('.compat-heading-copy');
  const compatProductPhoto=document.querySelector('#compat-product-photo');
  const compatProductPhotoFrame=compatProductPhoto?.closest('.compat-photo-frame');
  const compatProductTitle=document.querySelector('#compat-product-title');
  const compatProductDescription=document.querySelector('#compat-product-description');
  const compatProductTags=document.querySelector('#compat-product-tags');
  const compatSpecs=document.querySelector('#compat-specs');
  const compatHoverBand=document.querySelector('#compat-hover-band');
  const compatHoverLabels=[...compatHoverBand.querySelectorAll('span')];


  const compatibilityData={...applicabilityData};
  let compatPointerY=null;
  let hoveredCompatibilityRow=null;
  const hideCompatibilityHover=()=>{
    hoveredCompatibilityRow?.classList.remove('is-hovered');
    hoveredCompatibilityRow=null;
    compatTableWrap.classList.remove('is-hovered');
    compatHoverBand.classList.remove('is-visible');
    const summaryBand=compatSummary.querySelector('.compat-summary-hover-band');
    if(summaryBand)summaryBand.style.display='none';
  };
  const updateCompatibilitySummaryHover=clientY=>{
    const band=compatSummary.querySelector('.compat-summary-hover-band');
    if(!compatCollapsed||!band)return;
    const modificationColumn=compatSummary.querySelector('.compat-summary-modifications')?.getBoundingClientRect();
    const target=modificationColumn&&document.elementFromPoint(modificationColumn.left+modificationColumn.width/2,clientY)?.closest('.compat-summary-modification');
    if(!target||!compatSummary.contains(target)){
      band.style.display='none';
      return;
    }
    let top=0;
    let element=target;
    while(element&&element!==compatSummary){
      top+=element.offsetTop;
      element=element.offsetParent;
    }
    band.style.top=`${top}px`;
    band.style.height=`${target.offsetHeight}px`;
    band.style.display='block';
  };
  const updateCompatibilityHover=clientY=>{
    const tableRows=[...compatBody.rows].filter(row=>row.dataset.compatGroup!==undefined);
    if(compatCollapsed||!tableRows.length||window.matchMedia('(max-width:650px)').matches){
      hideCompatibilityHover();
      return;
    }
    let low=0;
    let high=tableRows.length;
    while(low<high){
      const middle=(low+high)>>1;
      if(tableRows[middle].getBoundingClientRect().bottom<=clientY)low=middle+1;
      else high=middle;
    }
    const row=tableRows[low];
    if(!row||row.getBoundingClientRect().top>clientY){
      hideCompatibilityHover();
      return;
    }
    const rowRect=row.getBoundingClientRect();
    if(hoveredCompatibilityRow!==row){
      hoveredCompatibilityRow?.classList.remove('is-hovered');
      row.classList.add('is-hovered');
      compatTableWrap.classList.add('is-hovered');
      hoveredCompatibilityRow=row;
    }
    compatHoverBand.style.top=`${rowRect.top-compatTableWrap.getBoundingClientRect().top}px`;
    compatHoverBand.style.height=`${rowRect.height}px`;
    compatHoverLabels[0].textContent=row.querySelector('.compat-group-0')?'':row.dataset.brand;
    compatHoverLabels[1].textContent=row.querySelector('.compat-group-1')?'':row.dataset.model;
    compatHoverLabels[2].textContent=row.querySelector('.compat-group-2')?'':row.dataset.modification;
    compatHoverBand.classList.add('is-visible');
  };
  let compatibilityHoverFrame=null;
  const scheduleCompatibilityHover=()=>{
    if(compatibilityHoverFrame!==null)return;
    compatibilityHoverFrame=requestAnimationFrame(()=>{
      compatibilityHoverFrame=null;
      if(compatPointerY===null)return;
      if(compatCollapsed)updateCompatibilitySummaryHover(compatPointerY);
      else updateCompatibilityHover(compatPointerY);
    });
  };

  const parseFit=fit=>{
    const parts=String(fit||'').trim().split(/\s+/).filter(Boolean);
    if(!parts.length)return null;
    const brand=parts.shift();
    const codeIndex=parts.findIndex(part=>part.startsWith('('));
    if(codeIndex<0)return {make:brand,model:parts.shift()||'',modification:parts.join(' ')};
    const model=parts.splice(0,codeIndex+1).join(' ');
    return {make:brand,model,modification:parts.join(' ')};
  };
  if (!apiCatalog) localCatalogProducts.forEach(product=>{
    const sku=String(product?.sku||'').toLocaleUpperCase('ru');
    if(!sku||compatibilityData[sku]?.length||!Array.isArray(product?.fits))return;
    const rows=product.fits.map(parseFit).filter(Boolean);
    if(rows.length)compatibilityData[sku]=rows;
  });
  let activeDetailValue='';
  const activeCompatibilityRows=()=>{
    const rows=compatibilityData[activeDetailValue];
    return Array.isArray(rows)?rows:[];
  };
  let compatCollapsed=false;
  const compatExpandedGroups=new Set();
  const compatModelMarkup=value=>escapeHtml(value).replace(/(\([^)]*\))/g,'<span class="compat-model-code">$1</span>');
  const compatEngineMarkup=value=>String(value??'').split(',').map((code,index,codes)=>`<span class="compat-engine-code">${escapeHtml(code.trim())}${index<codes.length-1?', ':''}</span>`).join('');
  const compatKey=(...parts)=>JSON.stringify(parts);
  const compatGroupKey=(brand,model)=>compatKey(brand,model);
  const compatibilityVehicleId=(brand,model,modification)=>[brand,model,modification].filter(Boolean).join(' ').toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
  const compatibilityCatalogUrl=row=>{
    if (apiCatalog) {
      const [make, model, modification, , dates, engineCode, powerHp, fuel, vehicleId] = row;
      return apiVehicleUrl({ vehicleId, make, model, modification, dates, engineCode, powerHp, fuel });
    }
    const [brand,model,modification,bodyStyle,dates,,engineCode,power,fuel]=row;
    const params=new URLSearchParams({vehicleId:compatibilityVehicleId(String(brand??''),String(model??''),String(modification??'')),make:String(brand??''),model:String(model??''),modification:String(modification??''),body:String(bodyStyle??''),dates:String(dates??''),engine:String(engineCode??''),power:String(power??''),fuel:String(fuel??'')});
    return `masterkit-parts-catalog.html?${params.toString()}`;
  };
  const renderCompatibilityHeader=(product,title)=>{
    if(!compatProductTags||!compatSpecs)return;
    const tagSpecs=(Array.isArray(product?.specs)?product.specs:[]).map(spec=>String(spec||'').split(/:\s*/)).filter(parts=>parts[0]&&parts[1]);
    const tags=tagSpecs.map(([label,value])=>`<span class="compat-product-tag"><span class="compat-product-tag-label">${escapeHtml(`${label}:`)}</span><span>${escapeHtml(value)}</span></span>`);
    compatProductTags.innerHTML=tags.join('');
    const properties=new Map((Array.isArray(product?.properties)?product.properties:[]).map(([label,value])=>[String(label||''),String(value??'')]));
    const packageSize=['Длина упаковки, мм','Ширина упаковки, мм','Высота упаковки, мм'].map(label=>properties.get(label)).filter(Boolean).join('×');
    const specRows=[['EAN-13',properties.get('EAN-13')],['Размер упаковки, мм',packageSize],['Масса, кг',properties.get('Масса, кг')]].filter(([,value])=>value);
    compatSpecs.innerHTML=specRows.map(([label,value])=>`<div class="compat-spec-row"><span class="compat-spec-label">${escapeHtml(label)}</span><span class="compat-spec-value">${escapeHtml(value)}</span></div>`).join('');
  };
  const syncCompatibilityYearsLayout=()=>{
    if(compatCollapsed||!compatTableWrap)return;
    const yearValues=[...compatBody.querySelectorAll('.compat-years-value')];
    compatTableWrap.classList.remove('is-years-wrapped');
    const shouldWrap=yearValues.some(value=>{
      const cell=value.closest('td');
      return cell&&value.scrollWidth>cell.clientWidth-14;
    });
    compatTableWrap.classList.toggle('is-years-wrapped',shouldWrap);
  };
  const syncCompatibilityHeaderPhoto=()=>{
    if(activeHeaderVariant==='product'){
      if(compatProductPhotoFrame)compatProductPhotoFrame.style.height=window.matchMedia('(max-width:650px)').matches?'100px':'140px';
      return;
    }
    if(!compatPhotoFrame||!compatHeadingCopy)return;
    if(window.matchMedia('(max-width:650px)').matches){
      compatPhotoFrame.style.height='50px';
      return;
    }
    compatPhotoFrame.style.height=`${compatHeadingCopy.scrollHeight}px`;
  };
  const syncCompatibilityStickyOffset=()=>{
    const searchLine=compatSearch?.querySelector('.compat-search-line');
    const height=searchLine?.getBoundingClientRect().height;
    const tableHeaderHeight=compatTableWrap?.querySelector('thead')?.getBoundingClientRect().height;
    if(Number.isFinite(height)&&height>0)compatModal.style.setProperty('--compat-search-sticky-height',`${height}px`);
    if(Number.isFinite(tableHeaderHeight)&&tableHeaderHeight>0)compatModal.style.setProperty('--compat-table-header-height',`${tableHeaderHeight}px`);
  };
  const applyCompatibilityHeaderVariant=(variant,{preserveVisibility=false}={})=>{
    activeHeaderVariant=variant==='product'?'product':'classic';
    compatModal?.classList.toggle('is-product-header',activeHeaderVariant==='product');
    if(classicHeader)classicHeader.hidden=preserveVisibility?false:activeHeaderVariant==='product';
    if(productHeader)productHeader.hidden=preserveVisibility?false:activeHeaderVariant!=='product';
    headerSwitchButtons.forEach(button=>{
      const isActive=button.dataset.compatHeader===activeHeaderVariant;
      button.classList.toggle('is-active',isActive);
      button.setAttribute('aria-pressed',String(isActive));
    });
    requestAnimationFrame(()=>{
      syncCompatibilityHeaderPhoto();
      syncCompatibilityStickyOffset();
    });
  };
  const setCompatibilityHeaderVariant=variant=>{
    applyCompatibilityHeaderVariant(variant);
  };
  setCompatibilityHeaderVariant(activeHeaderVariant);
  const compatAnchor=(key,value,className)=>`<span class="${className}" data-compat-key="${escapeHtml(key)}">${className==='compat-summary-model'?compatModelMarkup(value):escapeHtml(value)}</span>`;
  const renderCompatibilitySummary=matches=>{
    const brands=new Map();
    matches.forEach(([brand,model,modification])=>{
      if(!brands.has(brand))brands.set(brand,new Map());
      const models=brands.get(brand);
      if(!models.has(model))models.set(model,new Set());
      models.get(model).add(modification);
    });
    compatSummary.innerHTML='<div class="compat-summary-hover-band" aria-hidden="true"></div>'+[...brands].map(([brand,models])=>`<section class="compat-summary-group" aria-label="${escapeHtml(brand)}">${compatAnchor(compatKey(brand),brand,'compat-summary-brand')}<div class="compat-summary-models">${[...models].map(([model,modifications])=>`<div class="compat-summary-model-row mk-machine-row mk-machine-row--summary">${compatAnchor(compatKey(brand,model),model,'compat-summary-model mk-machine-row__model')}<span class="compat-summary-modifications mk-machine-row__modifications">${[...modifications].map(modification=>compatAnchor(compatKey(brand,model,modification),modification,'compat-summary-modification mk-machine-row__modification')).join('')}</span></div>`).join('')}</div></section>`).join('');
  };
  const compatibilityTableRow=row=>[
    row[0],
    row[1],
    row[2],
    row[3],
    row[4],
    row[5],
    row[6],
    row[7]
  ];
  const renderCompatibility=(resetScroll=true)=>{
    const rows=activeCompatibilityRows()
      .filter(row=>compatibilitySearchText(row).includes(compatQuery.value.trim().toLocaleLowerCase('ru')))
      .map(displayCompatibilityRow);
    if(compatFitCount){
      const totalMatches=activeCompatibilityRows().length;
      compatFitCount.hidden=false;
      compatFitCount.textContent=totalMatches
        ? `Подходит для ${totalMatches} ${totalMatches===1?'автомобиля':'автомобилей'}`
        : 'Совместимость не найдена';
    }
    compatSummary.hidden=!compatCollapsed;
    compatTableWrap.hidden=compatCollapsed;
    compatViewToggle.textContent=compatCollapsed?'Развернуть':'Свернуть';
    compatViewToggle.setAttribute('aria-expanded',String(!compatCollapsed));
    renderCompatibilitySummary(rows);
    compatTableWrap.classList.remove('is-years-wrapped');
    const cellContent=(value,column)=>{
      const dateParts=String(value??'').split(/\s+-\s+/);
      return column===4
        ? `<span class="compat-years-value${dateParts.length>1?' has-range':''}"><span>${escapeHtml(dateParts[0]||'')}</span><span>${escapeHtml(dateParts.slice(1).join(' - ')||'')}</span></span>`
        : column===5
          ? compatEngineMarkup(value)
        : escapeHtml(value);
    };
    const spanFor=(visibleRows,start,columns)=>{
      let end=start+1;
      while(end<visibleRows.length&&visibleRows[start].row.slice(0,columns).every((value,column)=>value===visibleRows[end].row[column]))end++;
      return end-start;
    };
    const visibleRows=[];
    const visibleGroupKeys=new Set();
    rows.forEach((row,index)=>{
      const key=compatGroupKey(row[0],row[1]);
      if(!visibleGroupKeys.has(key)||compatExpandedGroups.has(key)){
        visibleRows.push({row,index,key});
        visibleGroupKeys.add(key);
      }
    });
    [...compatExpandedGroups].forEach(key=>{if(!visibleGroupKeys.has(key))compatExpandedGroups.delete(key);});
    compatBody.innerHTML=visibleRows.map((entry,index)=>{
      const {row}=entry;
      const previous=visibleRows[index-1]?.row;
      const sameBrand=previous&&row[0]===previous[0];
      const sameModel=sameBrand&&row[1]===previous[1];
      const sameModification=sameModel&&row[2]===previous[2];
      const isGroupStart=!sameModel;
      const isExpanded=compatExpandedGroups.has(entry.key);
      const groupClass=`${!sameBrand?'brand-start':!sameModel?'model-start':!sameModification?'modification-start':''}${isGroupStart&&isExpanded?' compat-group-open':''}`.trim();
      const groupCell=(column,first)=>{
        if(!first)return '';
        const value=column===1?compatModelMarkup(row[column]):escapeHtml(row[column]);
        const label=`<span class="compat-sticky-label" data-compat-key="${escapeHtml(compatKey(...row.slice(0,column+1)))}">${value}</span>`;
        return `<td class="compat-group compat-group-${column}" rowspan="${spanFor(visibleRows,index,column+1)}" data-label="${compatLabels[column]}">${label}</td>`;
      };
      const dataCells=row.slice(2, 8).map((value,offset)=>{
        const column=offset+2;
        const toggle=isGroupStart&&column===7?`<button class="compat-group-toggle" type="button" data-compat-group-toggle="${escapeHtml(entry.key)}" aria-expanded="${isExpanded}" aria-label="${isExpanded?'Свернуть':'Раскрыть'} ${escapeHtml(row[0])} ${escapeHtml(row[1])}"><span class="compat-group-disclosure mk-disclosure" aria-hidden="true"></span></button>`:'';
        return `<td class="compat-data" data-col="${column}" data-label="${compatLabels[column]}">${isExpanded?cellContent(value,column):''}${toggle}</td>`;
      }).join('');
      const catalogUrl=compatibilityCatalogUrl(row);
      const rowLabel=[row[0],row[1],row[2]].filter(Boolean).join(' ');
      return `<tr class="mk-machine-row mk-machine-row--detail ${groupClass}" data-compat-group="${escapeHtml(entry.key)}" data-brand="${escapeHtml(row[0])}" data-model="${escapeHtml(row[1])}" data-modification="${escapeHtml(row[2])}" data-catalog-url="${escapeHtml(catalogUrl)}" tabindex="0" role="link" aria-label="Открыть каталог деталей для ${escapeHtml(rowLabel)}">${groupCell(0,!sameBrand)}${groupCell(1,!sameModel)}${dataCells}</tr>`;
    }).join('');
    if(!compatCollapsed)syncCompatibilityYearsLayout();
    compatEmpty.classList.toggle('is-visible',rows.length===0);
    if(resetScroll)compatScrollContainer.scrollTop=0;
    compatPointerY=null;
    hideCompatibilityHover();
  };
  const setCompatibilityViewVisibility=collapsed=>{
    compatSummary.hidden=!collapsed;
    compatTableWrap.hidden=collapsed;
    compatViewToggle.textContent=collapsed?'Развернуть':'Свернуть';
    compatViewToggle.setAttribute('aria-expanded',String(!collapsed));
    if(!collapsed)syncCompatibilityYearsLayout();
    compatPointerY=null;
    hideCompatibilityHover();
  };
  const compatibilitySearchValues=()=>[...new Set(activeCompatibilityRows().map(displayCompatibilityRow).map(([brand,model,modification])=>[brand,model,modification].filter(Boolean).join(' ')))];
  const compatSearchMotion=createSearchFieldMotion({
    field:compatQuery,
    container:compatQuery.closest('.compat-search'),
    placeholderNode:compatQueryPlaceholder,
    ghostNode:compatQueryGhost,
    getAnimatedValues:()=>compatibilitySearchValues().slice(0,8),
    getGhostMatch:value=>{
      const normalizedValue=value.toLocaleUpperCase('ru');
      if(normalizedValue.length<2)return '';
      return compatibilitySearchValues().find(example=>example.toLocaleUpperCase('ru').startsWith(normalizedValue)&&example.length>value.length)||'';
    },
    animate:false,
    placeholderText:'Поиск по машине',
    hidePlaceholderOnFocus:false,
    onInput:()=>renderCompatibility()
  });
  let compatTrigger=null;
  const openDetailModal=(value,title,image,trigger=null)=>{
    const sku=String(value||'').toLocaleUpperCase('ru');
    const product=localProductsBySku.get(sku);
    if (apiCatalog && !product) return;
    const groupProducts=localCatalogProducts.filter(item=>String(item.sku||'').toLocaleUpperCase('ru').startsWith(sku));
    const selection=product||{
      sku,
      description:title,
      localImage:image,
      properties:[],
      specs:[],
      fits:[...new Set(groupProducts.flatMap(item=>item.fits||[]))]
    };
    // Детальный поиск всегда использует тот же popup, что и каталог деталей.
    // Это сохраняет единый layout, motion и состояния на desktop и mobile.
    window.MasterKitComponents.openProductPopup(sku,trigger||input,selection)
      .catch(error=>console.error('Product popup failed',error));
  };
  const closeDetailModal=()=>{
    if(detailModal.open)detailModal.close();
  };
  const {getSuggestionGroup,getDisplaySuggestionItems} = model;
  const suggestionMinimum=()=>searchMode==='engine'?1:3;
  const formatSuggestionCount=()=>{
    const count=catalogSuggestionCount;
    const isGroupBrowse=searchMode==='part'&&input.value.trim().length===3&&catalogSuggestionItems.some(item=>item.type==='groupPrefix'&&item.group);
    if(isGroupBrowse){
      if(count===1)return 'Найдена 1 товарная группа';
      return `Найдено ${count} товарных групп`;
    }
    if(searchMode==='part'){
      if(count>=5)return 'Найдено 5+ деталей';
      if(count===1)return 'Найдена 1 деталь';
      if(count>1)return `Найдено ${count} деталей`;
      return 'Детали не найдены';
    }
    if(searchMode==='engine')return count===1?'Найден 1 код двигателя':`Найдено ${count} кодов двигателя`;
    return count===1?'Найдена 1 модель автомобиля':`Найдено ${count} моделей автомобилей`;
  };
  const machineSuggestionButton=(label,action,selected=false,value=label)=>`<button class="machine-suggestion-option mk-vehicle-picker__option${selected?' is-selected':''}" type="button" data-machine-${action}="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
  const machineSuggestionScrollMarkup='<div class="mk-scroll-indicator mk-scroll-indicator--vertical machine-suggestion-scroll-control" aria-hidden="true"><span class="mk-scroll-indicator__track machine-suggestion-scroll-track"><span class="mk-scroll-indicator__thumb machine-suggestion-scroll-thumb"></span></span></div>';
  const updateMachineSuggestionFades=()=>{
    const sync=()=>suggestions.querySelectorAll('.machine-suggestion-scroll-frame').forEach(frame=>{
      const list=frame.querySelector('.machine-suggestion-list');
      const shell=frame.parentElement;
      const thumb=shell?.querySelector('.machine-suggestion-scroll-thumb');
      if(!list||!thumb){
        frame.classList.remove('is-fade-scroll');
        frame.classList.remove('is-scrollable');
        shell?.classList.remove('is-scrollable');
        return;
      }
      const label=frame.querySelector('.machine-suggestion-label');
      const optionCount=list.querySelectorAll('.machine-suggestion-option').length;
      const maxHeight=parseFloat(getComputedStyle(frame).maxHeight);
      const contentHeight=(label?.offsetHeight||0)+list.scrollHeight;
      const maxScroll=Math.max(0,frame.scrollHeight-frame.clientHeight);
      const hasOverflow=optionCount>2&&Number.isFinite(maxHeight)&&contentHeight>maxHeight+1;
      frame.classList.toggle('is-fade-scroll',optionCount>2&&Number.isFinite(maxHeight)&&contentHeight>maxHeight+1);
      frame.classList.toggle('is-scrollable',hasOverflow);
      shell?.classList.toggle('is-scrollable',hasOverflow);
      if(hasOverflow){
        const control=shell?.querySelector('.machine-suggestion-scroll-control');
        const controlStyle=control?getComputedStyle(control):null;
        const topOffset=parseFloat(controlStyle?.top||'0')||0;
        const bottomOffset=parseFloat(controlStyle?.bottom||'0')||0;
        const trackHeight=Math.max(0,frame.clientHeight-topOffset-bottomOffset);
        const thumbHeight=Math.min(100,(trackHeight/frame.scrollHeight)*100);
        const thumbOffset=maxScroll?(frame.scrollTop/maxScroll)*(100-thumbHeight):0;
        thumb.style.setProperty('--mk-machine-suggestion-scroll-thumb-height',`${thumbHeight}%`);
        thumb.style.setProperty('--mk-machine-suggestion-scroll-thumb-offset',`${thumbOffset}%`);
      }
      if(frame.dataset.machineScrollBound!=='true'){
        frame.addEventListener('scroll',sync,{passive:true});
        frame.dataset.machineScrollBound='true';
      }
    });
    sync();
    requestAnimationFrame(sync);
  };
  const updateMachineSuggestionLayout=(preserveBrandScrollTop=null,animateSelectedBrand=false)=>{
    if(Number.isFinite(preserveBrandScrollTop)){
      const frame=suggestions.querySelector('.machine-suggestion-layout.has-selected-brand .machine-suggestion-scroll-frame');
      if(frame)frame.scrollTop=Math.max(0,Math.min(preserveBrandScrollTop,frame.scrollHeight-frame.clientHeight));
    }
    updateMachineSuggestionFades();
    if(animateSelectedBrand){
      const selected=suggestions.querySelector('.machine-suggestion-layout.has-selected-brand .machine-suggestion-option.is-selected');
      if(selected){
        selected.classList.add('is-color-entering');
        selected.offsetWidth;
        requestAnimationFrame(()=>selected.classList.remove('is-color-entering'));
      }
    }
  };
  const renderMachineConfigurations=()=>{
    const configurations=getMachineConfigurations(selectedMachineBrand,selectedMachineModel);
    visibleMachineConfigurations=configurations;
    suggestions.hidden=false;
    if(window.matchMedia('(max-width:650px)').matches&&configurations.length){
      renderSuggestionContent(window.MasterKitComponents.renderMobileVehicleConfigurations(
        compatModelMarkup(selectedMachineModel), configurations, escapeHtml
      ));
      return;
    }
    const rows=configurations.map((configuration,index)=>{
      const repeatedModification=index>0&&configurations[index-1].modification===configuration.modification;
      const hasFollowingModification=index<configurations.length-1&&configurations[index+1].modification===configuration.modification;
      const modificationCell=repeatedModification
        ? '<span class="machine-configurations-cell machine-configurations-modification" role="cell" aria-hidden="true"></span>'
        : `<span class="machine-configurations-cell machine-configurations-modification" role="cell">${escapeHtml(configuration.modification)}</span>`;
      return `<button class="machine-configurations-row mk-machine-row mk-machine-row--configuration mk-search-configurations__row${repeatedModification?' is-modification-continuation':''}${hasFollowingModification?' is-modification-group-start':''}" role="row" type="button" data-machine-configuration="${index}">${modificationCell}<span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.bodyStyle||'—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.dates||'—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.displacement||'—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.engineCode||'—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.power||'—')}</span><span class="machine-configurations-cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.fuel||'—')}</span></button>`;
    }).join('');
    renderSuggestionContent(`<section class="machine-configurations mk-search-configurations"><div class="machine-configurations-table mk-search-configurations__table" role="table" aria-label="Конфигурации автомобиля"><div class="machine-configurations-row mk-search-configurations__row is-header" role="row"><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Модификация</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Кузов</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Годы</span><span class="machine-configurations-cell mk-search-configurations__cell machine-configurations-engine-header" role="columnheader">Двигатель: объем, код, мощность</span><span class="machine-configurations-cell mk-search-configurations__cell" role="columnheader">Топливо</span></div>${rows||'<p class="search-suggestion-empty mk-search-suggestion__empty">Конфигурации не найдены</p>'}</div></section>`,true);
  };
  let suggestionContentSwapToken=0;
  const clearSuggestions=()=>{
    suggestionContentSwapToken+=1;
    suggestions.hidden=true;
    suggestions.innerHTML='';
  };
  const hideMachineSuggestions=clearSuggestions;
  const getSuggestionStateDuration=()=>{
    const seconds=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-state'));
    return Number.isFinite(seconds)?seconds*1000:360;
  };
  const renderSuggestionContent=(markup,animate=false,onRendered)=>{
    const token=++suggestionContentSwapToken;
    const nextMarkup=`<div class="search-suggestions-content">${markup}</div>`;
    const current=suggestions.querySelector('.search-suggestions-content');
    if(!animate||!current){
      suggestions.innerHTML=nextMarkup;
      onRendered?.();
      return;
    }
    current.classList.add('is-leaving');
    window.setTimeout(()=>{
      if(token!==suggestionContentSwapToken)return;
      suggestions.innerHTML=nextMarkup;
      const next=suggestions.querySelector('.search-suggestions-content');
      if(!next)return;
      next.classList.add('is-entering');
      onRendered?.();
      requestAnimationFrame(()=>{
        if(token!==suggestionContentSwapToken)return;
        next.classList.add('is-visible');
      });
    },getSuggestionStateDuration());
  };
  const suggestionLoader=()=>`<div class="search-suggestions-content"><div class="search-suggestions-loader" role="status" aria-live="polite"><span class="sr-only">Подбираем варианты</span><div class="search-suggestions-skeleton" aria-hidden="true"><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div><div class="search-suggestions-skeleton-row"><i class="search-suggestions-skeleton-thumb"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--title"></i><i class="search-suggestions-skeleton-line search-suggestions-skeleton-line--code"></i></div></div></div></div>`;
  const machineSuggestionLoader=()=>`<div class="search-suggestions-content"><div class="search-suggestions-loader machine-search-suggestions-loader" role="status" aria-live="polite"><span class="sr-only">Подбираем марки и модели</span><div class="machine-search-suggestions-skeleton" aria-hidden="true"><div class="machine-search-suggestions-skeleton-column"><i class="machine-search-suggestions-skeleton-label"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--short"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i></div><div class="machine-search-suggestions-skeleton-column"><i class="machine-search-suggestions-skeleton-label"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--wide"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--short"></i><i class="machine-search-suggestions-skeleton-line machine-search-suggestions-skeleton-line--medium"></i></div></div></div></div>`;
  const renderMachineSuggestions=({animate=false,preserveBrandScrollTop=null,animateSelectedBrand=false}={})=>{
    suggestions.classList.add('is-machine-suggestions');
    if(suggestionLoading){
      suggestions.hidden=false;
      if(!suggestions.querySelector('.search-suggestions-loader')){
        suggestionContentSwapToken+=1;
        suggestions.innerHTML=machineSuggestionLoader();
      }
      return;
    }
    if(selectedMachineModel){
      renderMachineConfigurations();
      return;
    }
    const query=input.value.trim().toLocaleUpperCase('ru');
    if(!selectedMachineBrand){
      const inferredBrand=machineBrands
        .filter(brand=>query===brand||query.startsWith(`${brand} `))
        .sort((left,right)=>right.length-left.length)[0];
      if(inferredBrand) selectedMachineBrand=inferredBrand;
    }
    const brandQuery=selectedMachineBrand?'':query;
    const visibleBrands=machineBrands.filter(brand=>!brandQuery||brand.startsWith(brandQuery)).slice(0,40);
    const brandsMarkup=visibleBrands.map(brand=>machineSuggestionButton(getMachineBrandLabel(brand),'brand',brand===selectedMachineBrand,brand)).join('');
    if(!selectedMachineBrand){
      suggestions.hidden=false;
      renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout is-brands-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${brandsMarkup||'<p class="search-suggestion-empty">Марка не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,animate,()=>updateMachineSuggestionLayout(preserveBrandScrollTop));
      return;
    }
    const models=(machineModelsByBrand.get(selectedMachineBrand)||[]).filter(item=>{
      const modelQuery=apiCatalog
        ? (query.startsWith(selectedMachineBrand) ? query.slice(selectedMachineBrand.length).trim() : query)
        : query===selectedMachineBrand?'' : query.replace(new RegExp(`^${selectedMachineBrand}\\s*`,'i'),'').trim();
      return !modelQuery||item.label.toLocaleUpperCase('ru').startsWith(modelQuery);
    }).slice(0,40);
    const modelMarkup=models.map(item=>machineSuggestionButton(item.label,'model')).join('');
    suggestions.hidden=false;
    if(window.matchMedia('(max-width:650px)').matches){
      renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout is-models-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Модель</p><div class="machine-suggestion-list">${modelMarkup||'<p class="search-suggestion-empty">Модель не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,animate,()=>updateMachineSuggestionLayout(null,animateSelectedBrand));
      return;
    }
    renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout has-selected-brand"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${machineBrands.map(brand=>machineSuggestionButton(getMachineBrandLabel(brand),'brand',brand===selectedMachineBrand,brand)).join('')}</div></div>${machineSuggestionScrollMarkup}</div></section><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Модель</p><div class="machine-suggestion-list">${modelMarkup||'<p class="search-suggestion-empty">Модель не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,animate,()=>updateMachineSuggestionLayout(preserveBrandScrollTop,animateSelectedBrand));
  };
  const renderEngineSuggestions=({animate=false}={})=>{
    suggestions.classList.add('is-machine-suggestions');
    if(suggestionLoading){
      suggestions.hidden=false;
      if(!suggestions.querySelector('.search-suggestions-loader')){
        suggestionContentSwapToken+=1;
        suggestions.innerHTML=machineSuggestionLoader().replace('Подбираем марки и модели','Подбираем коды двигателей');
      }
      return;
    }
    const engineItems=apiCatalog&&input.value.trim()
      ? catalogSuggestionItems
      : model.getEngineSuggestionItems(input.value.trim());
    const codes=engineItems
      .filter(item=>item.type==='motorCode'||item.type==='article')
      .map(item=>String(item.value||''))
      .filter(Boolean);
    suggestions.hidden=false;
    const codeMarkup=codes.map(value=>`<button class="machine-suggestion-option mk-vehicle-picker__option" type="button" data-suggestion-value="${escapeHtml(value)}">${escapeHtml(value)}</button>`).join('');
    renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout is-engine-suggestions is-brands-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Код двигателя</p><div class="machine-suggestion-list">${codeMarkup||'<p class="search-suggestion-empty">Код двигателя не найден</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,animate,()=>updateMachineSuggestionLayout());
  };
  const getSearchLoadingDuration=()=>{
    const seconds=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mk-motion-search-loading'));
    return Number.isFinite(seconds)?seconds*1000:360;
  };
  const setSuggestionLoading=isLoading=>{
    if(isLoading){
      suggestionLoading=true;
      suggestionLoadingStartedAt=performance.now();
      suggestionLoadingToken+=1;
      renderSuggestions();
      return;
    }
    const token=suggestionLoadingToken;
    const delay=Math.max(0,getSearchLoadingDuration()-(performance.now()-suggestionLoadingStartedAt));
    window.setTimeout(()=>{
      if(token!==suggestionLoadingToken)return;
      suggestionLoading=false;
      renderSuggestions({animate:true});
    },delay);
  };
  const renderSuggestions=({animate=false}={})=>{
    if(searchMode==='machine'){
      renderMachineSuggestions({animate});
      return;
    }
    if(searchMode==='engine'){
      renderEngineSuggestions({animate});
      return;
    }
    suggestions.classList.remove('is-machine-suggestions');
    const query=input.value.trim();
    const shouldShow=query.length>=suggestionMinimum();
    suggestions.hidden=!shouldShow;
    if(!shouldShow){
      suggestionContentSwapToken+=1;
      suggestions.innerHTML='';
      return;
    }

    if(suggestionLoading){
      suggestions.innerHTML=suggestionLoader();
      return;
    }

    if (suggestionError) {
      renderSuggestionContent('<p class="search-suggestion-empty" role="status">Не удалось загрузить подсказки</p>', animate);
      return;
    }
    if(!catalogSuggestionItems.length){
      renderSuggestionContent('<p class="search-suggestion-empty">Ничего не найдено</p>',animate);
      return;
    }

    const displayItems = getDisplaySuggestionItems(catalogSuggestionItems);
    const groups = groupSuggestionRows(displayItems, searchMode, getSuggestionGroup);
    renderSuggestionContent(renderSuggestionResults(formatSuggestionCount(), groups), animate);
  };
  const getEnterSuggestion=()=>{
    const normalizedQuery=input.value.trim().toLocaleUpperCase('ru');
    if(!normalizedQuery)return null;
    if (searchMode === 'engine') return catalogSuggestionItems[0] ?? null;
    const ghostValue=`${normalizedQuery}${contextualPlaceholder.textContent||''}`;
    if(contextualPlaceholder.classList.contains('is-visible')&&ghostValue.length>normalizedQuery.length){
      const product=localProductsBySku.get(ghostValue);
      return product?getLocalProductSuggestion(product,getCatalogGroupByPrefix(ghostValue)):{value:ghostValue,type:'article',sku:ghostValue};
    }
    const displayItems=getDisplaySuggestionItems(catalogSuggestionItems);
    const exactMatch=displayItems.find(item=>{
      const value=String(item?.value||'').toLocaleUpperCase('ru');
      return item?.type!=='groupPrefix'&&value===normalizedQuery;
    });
    if(exactMatch)return exactMatch;
    const match=displayItems.find(item=>{
      const value=String(item?.value||'').toLocaleUpperCase('ru');
      return item?.type!=='groupPrefix'&&value.startsWith(normalizedQuery);
    });
    if(match)return match;
    return null;
  };
  const openVehicleSearchSuggestion=suggestion=>{
    const value=String(suggestion?.value||'').trim();
    if(!value)return false;
    const row=machineSuggestionRows.find(item=>item.value.toLocaleUpperCase('ru')===value.toLocaleUpperCase('ru'));
    if(row){
      selectedMachineBrand=row.group;
      selectedMachineModel=row.label;
      input.value=row.value;
    }
    syncState();
    renderMachineConfigurations();
    return true;
  };
  const openEngineSearchSuggestion=suggestion=>{
    const value=String(suggestion?.value||'').trim().toLocaleUpperCase('ru');
    if(!value)return false;
    const url=`masterkit-parts-catalog.html?mode=engine&engine=${encodeURIComponent(value)}`;
    if(isMenuSearch){
      sendMenuMessage('mk-menu-search-navigate',{url});
      return true;
    }
    window.location.assign(url);
    return true;
  };
  let partsResultsActivationPromise=null;
  let partsResultsStylesPromise=null;
  const activatePartsResults=async url=>{
    if(document.body.classList.contains('parts-catalog-page')){
      window.location.href=url;
      return;
    }
    try{
      history.pushState({partsResults:true},'',url);
    }catch(error){
      window.location.href=url;
      return;
    }
    const resultShell=document.querySelector('#parts-results-shell');
    if(!resultShell){
      window.location.href=url;
      return;
    }
    const resultTabs=resultShell.querySelector('.tabs');
    const searchModeTags=document.querySelector('#search-main .search-static-tags');
    const preparePartsResults=async()=>{
      document.body.classList.add('parts-catalog-page','standalone-parts-results-page','parts-results-pending');
      document.querySelector('#search-main')?.classList.add('parts-results-search');
      const resultsEyebrow=document.querySelector('#search-main .search-eyebrow');
      if(resultsEyebrow)resultsEyebrow.textContent='Результаты поиска';
      suggestions.hidden=true;
      suggestions.innerHTML='';
      if(!document.querySelector('.parts-results-sticky-region')){
        const stickyRegion=document.createElement('div');
        stickyRegion.className='parts-results-sticky-region';
        resultShell.parentNode.insertBefore(stickyRegion,resultShell);
        stickyRegion.append(form);
        searchModeTags?.remove();
        if(resultTabs)stickyRegion.append(resultTabs);
      }
      if(!partsResultsStylesPromise){
        partsResultsStylesPromise=new Promise((resolve,reject)=>{
          const styles=document.createElement('link');
          styles.rel='stylesheet';
          styles.href='masterkit-catalog-results.css?v=results-layout-2';
          styles.onload=resolve;
          styles.onerror=reject;
          document.head.append(styles);
        });
      }
      await partsResultsStylesPromise;
      resultShell.hidden=false;
      if(!partsResultsActivationPromise){
        partsResultsActivationPromise=new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src='masterkit-catalog.js?v=category-filter-5';
          script.onload=()=>Promise.resolve(window.masterkitInlineCatalogReady).then(resolve,reject);
          script.onerror=reject;
          document.body.append(script);
        });
      }
      await partsResultsActivationPromise;
      document.body.classList.remove('parts-results-pending');
      document.body.classList.add('parts-results-ready');
    };
    try{
      if(document.startViewTransition){
        await document.startViewTransition(preparePartsResults).finished;
      }else{
        await preparePartsResults();
      }
    }catch(error){
      window.location.href=url;
    }
  };
  const openMachineConfiguration=configuration=>{
    if(!configuration)return;
    const vehicleId=configuration.vehicleId||[selectedMachineBrand,selectedMachineModel,configuration.modification].join(' ').toLocaleLowerCase('ru').replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,'');
    const params=new URLSearchParams({vehicleId,make:selectedMachineBrand,model:selectedMachineModel,modification:configuration.modification,dates:configuration.dates,engine:configuration.engineCode,power:configuration.power,fuel:configuration.fuel});
    const url=`masterkit-parts-catalog.html?${params.toString()}`;
    if (isMenuSearch) {
      sendMenuMessage('mk-menu-search-navigate', { url });
      return;
    }
    if(window.matchMedia('(max-width:650px)').matches)window.location.assign(url);
    else activatePartsResults(url);
  };
  window.addEventListener('popstate',()=>{
    if(document.body.classList.contains('parts-catalog-page')&&!new URLSearchParams(window.location.search).has('vehicleId')){
      window.location.reload();
    }
  });
  const openEnterSuggestion=()=>{
    const suggestion=getEnterSuggestion();
    if(!suggestion)return false;
    const value=String(suggestion.value||'').toLocaleUpperCase('ru');
    if(searchMode==='machine')return openVehicleSearchSuggestion(suggestion);
    if(searchMode==='engine')return openEngineSearchSuggestion(suggestion);
    input.value=value;
    syncState();
    suggestions.hidden=true;
    suggestions.innerHTML='';
    openDetailModal(value,getSuggestionGroup(suggestion),suggestion.image||'',input);
    return true;
  };

  const setSuggestionItems = items => {
    const prepared = prepareSuggestions(items, input.value, searchMode, model, apiCatalog ? [] : partSuggestionRows);
    catalogSuggestionItems = prepared.items;
    catalogSuggestionValues = prepared.values;
    catalogSuggestionCount = prepared.count;
    updateContextualPlaceholder();
    renderSuggestions();
  };

  const requestCatalogSuggestions = bindSuggestionRequests({
    input,
    getMode: () => searchMode,
    suggest: async request => apiCatalog && request.mode === 'machine'
      ? model.getMachineSuggestionItems(request.query)
      : searchService.suggest(request),
    setLoading: setSuggestionLoading,
    setItems: setSuggestionItems,
    onError: apiCatalog ? error => { suggestionError = error; } : undefined,
  });

  const normalizeInput=()=>{
    const value=input.value;
    const normalized=value.toLocaleUpperCase('ru');
    const trimmed=normalized.trim();
    const alias=russianBrandAliases.get(trimmed);
    const nextValue=alias?normalized.replace(trimmed,alias):normalized;
    if(value===nextValue)return;
    const start=input.selectionStart;
    const end=input.selectionEnd;
    input.value=nextValue;
    if(start!==null&&end!==null){
      const nextCaret=alias?nextValue.length:start;
      input.setSelectionRange(nextCaret,nextCaret+(end-start));
    }
  };

  suggestions.addEventListener('mousedown',event=>{
    if(searchMode==='machine'&&event.target.closest('[data-machine-brand],[data-machine-model],[data-machine-configuration],[data-machine-config-toggle]'))event.preventDefault();
  });
  suggestions.addEventListener('click',event=>{
    const toggle=event.target.closest('[data-machine-config-toggle]');
    if(toggle){
      window.MasterKitComponents.toggleMobileVehicleConfigurations(toggle);
      return;
    }
    const configuration=event.target.closest('[data-machine-configuration]');
    if(configuration){
      const configurationIndex=Number(configuration.dataset.machineConfiguration);
      const currentConfigurations=visibleMachineConfigurations.length
        ? visibleMachineConfigurations
        : getMachineConfigurations(selectedMachineBrand,selectedMachineModel);
      const selectedConfiguration=currentConfigurations[configurationIndex];
      if(selectedConfiguration){
        openMachineConfiguration(selectedConfiguration);
        return;
      }
    }
    const brand=event.target.closest('[data-machine-brand]');
    if(brand&&searchMode==='machine'){
      const brandScrollFrame=suggestions.querySelector('.machine-suggestion-scroll-frame');
      const preserveBrandScrollTop=brandScrollFrame?.scrollTop||0;
      selectedMachineBrand=brand.dataset.machineBrand||'';
      selectedMachineModel='';
      input.value=selectedMachineBrand;
      syncState();
      renderMachineSuggestions({preserveBrandScrollTop,animateSelectedBrand:true});
      window.setTimeout(()=>input.focus({preventScroll:true}),0);
      return;
    }
    const model=event.target.closest('[data-machine-model]');
    if(model&&searchMode==='machine'){
      const value=[selectedMachineBrand,model.dataset.machineModel||''].filter(Boolean).join(' ');
      openVehicleSearchSuggestion({value});
      return;
    }
    const suggestion=event.target.closest('[data-suggestion-value]');
    if(!suggestion)return;
    if(searchMode==='machine'){
      openVehicleSearchSuggestion({value:suggestion.dataset.suggestionValue||''});
      return;
    }
    if(searchMode==='engine'){
      openEngineSearchSuggestion({value:suggestion.dataset.suggestionValue||''});
      return;
    }
    openDetailModal(suggestion.dataset.suggestionValue||'',suggestion.dataset.suggestionTitle||'',suggestion.dataset.suggestionImage||'',suggestion);
  });
  headerSwitchButtons.forEach(button=>button.addEventListener('click',()=>setCompatibilityHeaderVariant(button.dataset.compatHeader,true)));
  detailModal.querySelectorAll('.compat-close').forEach(button=>button.addEventListener('click',closeDetailModal));
  detailModal.addEventListener('click',event=>{
    if(event.target===detailModal)closeDetailModal();
  });
  const visibleCompatibilityAnchor=()=>{
    if(compatScrollContainer.scrollTop<2)return null;
    const viewport=compatScrollContainer.getBoundingClientRect();
    let best=null;
    for(const element of compatResults.querySelectorAll('[data-compat-key]')){
      const rect=element.getBoundingClientRect();
      if(rect.bottom<=viewport.top||rect.top>=viewport.bottom)continue;
      const depth=JSON.parse(element.dataset.compatKey).length;
      if(!best||depth>best.depth||(depth===best.depth&&rect.top<best.top))best={key:element.dataset.compatKey,depth,top:rect.top,offset:rect.top-viewport.top};
    }
    return best;
  };
  const restoreCompatibilityAnchor=anchor=>{
    if(!anchor){
      compatScrollContainer.scrollTop=0;
      return;
    }
    const element=[...compatResults.querySelectorAll('[data-compat-key]')].find(candidate=>candidate.dataset.compatKey===anchor.key);
    if(!element)return;
    const viewport=compatScrollContainer.getBoundingClientRect();
    compatScrollContainer.scrollTop+=element.getBoundingClientRect().top-viewport.top-anchor.offset;
  };
  let compatLastScrollTop=0;
  let compatScrollSwitchTimer=null;
  const compatScrollCollapseThreshold=64;
  const compatScrollExpandThreshold=8;
  let compatibilityViewSwitching=false;
  const compatibilityTopTransitionDuration=520;
  const compatibilityTopTransitionEasing='cubic-bezier(.4,0,.2,1)';
  const scheduleCompatibilityScrollTransition=(headerVariant,collapsed)=>{
    window.clearTimeout(compatScrollSwitchTimer);
    compatScrollSwitchTimer=window.setTimeout(()=>{
      compatScrollSwitchTimer=null;
      const scrollTop=compatScrollContainer.scrollTop;
      const isValidTarget=headerVariant==='classic'
        ? scrollTop>=compatScrollCollapseThreshold
        : scrollTop<=compatScrollExpandThreshold;
      if(isValidTarget)transitionCompatibilityState(headerVariant,collapsed,{crossfade:false});
    },110);
  };
  const transitionCompatibilityState=(headerVariant,collapsed,{crossfade=true}={})=>{
    if(compatibilityViewSwitching)return;
    if(activeHeaderVariant===headerVariant&&compatCollapsed===collapsed)return;
    compatibilityViewSwitching=true;
    compatViewToggle.disabled=true;
    const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const currentTopHeight=compatTop?.getBoundingClientRect().height;
    const currentSearchHeight=compatSearch?.getBoundingClientRect().height;
    const anchor=visibleCompatibilityAnchor();
    const initialHeaderVariant=activeHeaderVariant;
    const applyState=(preserveHeader=false)=>{
      compatCollapsed=collapsed;
      applyCompatibilityHeaderVariant(headerVariant,{preserveVisibility:preserveHeader});
      setCompatibilityViewVisibility(collapsed);
      restoreCompatibilityAnchor(anchor);
      compatLastScrollTop=compatScrollContainer.scrollTop;
    };
    const headerOpacityDuration=360;
    let finishHeaderCrossfade=()=>{};
    const startHeaderCrossfade=()=>{
      const fromHeader=initialHeaderVariant==='product'?productHeader:classicHeader;
      const toHeader=headerVariant==='product'?productHeader:classicHeader;
      if(!fromHeader||!toHeader||fromHeader===toHeader)return;
      applyCompatibilityHeaderVariant(headerVariant,{preserveVisibility:true});
      fromHeader.hidden=false;
      toHeader.hidden=false;
      fromHeader.style.position='absolute';
      fromHeader.style.top='0';
      fromHeader.style.left='0';
      fromHeader.style.right='0';
      fromHeader.style.bottom='auto';
      fromHeader.style.width='100%';
      fromHeader.style.height='auto';
      fromHeader.style.zIndex='1';
      fromHeader.style.opacity='1';
      fromHeader.style.pointerEvents='none';
      fromHeader.style.willChange='opacity';
      toHeader.style.position='absolute';
      toHeader.style.top='0';
      toHeader.style.left='0';
      toHeader.style.right='0';
      toHeader.style.bottom='auto';
      toHeader.style.width='100%';
      toHeader.style.height='auto';
      toHeader.style.zIndex='2';
      toHeader.style.opacity='0';
      toHeader.style.pointerEvents='none';
      toHeader.style.willChange='opacity';
      toHeader.style.transition='none';
      fromHeader.style.transition='none';
      requestAnimationFrame(()=>{
        const opacityTransition=`opacity ${headerOpacityDuration}ms ${compatibilityTopTransitionEasing}`;
        fromHeader.style.transition=opacityTransition;
        toHeader.style.transition=opacityTransition;
        fromHeader.style.opacity='0';
        toHeader.style.opacity='1';
      });
      finishHeaderCrossfade=()=>{
        applyCompatibilityHeaderVariant(headerVariant);
        [fromHeader,toHeader].forEach(header=>{
          header.style.position='';
          header.style.top='';
          header.style.left='';
          header.style.right='';
          header.style.bottom='';
          header.style.width='';
          header.style.height='';
          header.style.zIndex='';
          header.style.opacity='';
          header.style.pointerEvents='';
          header.style.willChange='';
          header.style.transition='';
        });
      };
    };
    const finish=()=>{
      compatViewToggle.disabled=false;
      compatibilityViewSwitching=false;
      if(compatSearch)compatSearch.style.marginTop='';
      compatTop.style.background='';
      compatTop.style.backgroundColor='';
      scheduleCompatibilityHover();
    };
    if(!compatTop||reducedMotion||!Number.isFinite(currentTopHeight)){
      applyState();
      finish();
      return;
    }

    compatTop.style.transition='none';
    compatTop.style.flex=`0 0 ${currentTopHeight}px`;
    compatTop.style.overflow='hidden';
    compatTop.style.willChange='flex-basis';
    compatTop.style.background=initialHeaderVariant==='product'?'#f4f4f4':'#fff';
    if(compatSearch)compatSearch.style.marginTop='auto';
    void compatTop.offsetHeight;
    let targetTopHeight;
    let targetSearchHeight=currentSearchHeight;
    const keepProductHeaderDuringCollapse=headerVariant==='classic'&&initialHeaderVariant==='product';
    if(keepProductHeaderDuringCollapse&&crossfade){
      compatCollapsed=collapsed;
      setCompatibilityViewVisibility(collapsed);
      restoreCompatibilityAnchor(anchor);
      compatLastScrollTop=compatScrollContainer.scrollTop;
      compatTop.style.flex='';
      applyCompatibilityHeaderVariant('classic');
      targetTopHeight=compatTop.getBoundingClientRect().height;
      targetSearchHeight=compatSearch?.getBoundingClientRect().height||targetSearchHeight;
      applyCompatibilityHeaderVariant('product');
    }else{
      applyState(crossfade);
      compatTop.style.flex='';
      targetTopHeight=compatTop.getBoundingClientRect().height;
      targetSearchHeight=compatSearch?.getBoundingClientRect().height||targetSearchHeight;
    }
    compatTop.style.flex=`0 0 ${currentTopHeight}px`;
    if(compatSearch&&Number.isFinite(currentSearchHeight)){
      compatSearch.style.flex=`0 0 ${currentSearchHeight}px`;
      compatSearch.style.transition='none';
    }
    if(compatFitCount){
      compatFitCount.style.opacity=initialHeaderVariant==='product'?'1':'0';
      compatFitCount.style.transition='none';
    }
    void compatTop.offsetHeight;
    if(crossfade)startHeaderCrossfade();
    compatTop.style.transition=`flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}, background-color ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
    if(compatSearch&&Number.isFinite(targetSearchHeight)){
      compatSearch.style.transition=`flex-basis ${compatibilityTopTransitionDuration}ms ${compatibilityTopTransitionEasing}`;
    }
    if(compatFitCount){
      const countTransitionDelay=headerVariant==='product'?220:0;
      compatFitCount.style.transition=`opacity ${headerOpacityDuration}ms ${compatibilityTopTransitionEasing} ${countTransitionDelay}ms`;
    }
    requestAnimationFrame(()=>{
      compatTop.style.flexBasis=`${targetTopHeight}px`;
      compatTop.style.backgroundColor=headerVariant==='product'?'#f4f4f4':'#fff';
      if(compatSearch&&Number.isFinite(targetSearchHeight))compatSearch.style.flexBasis=`${targetSearchHeight}px`;
      if(compatFitCount)compatFitCount.style.opacity=headerVariant==='product'?'1':'0';
    });
    window.setTimeout(()=>{
      compatTop.style.transition='';
      compatTop.style.flex='';
      compatTop.style.overflow='';
      compatTop.style.willChange='';
      if(compatSearch){
        compatSearch.style.flex='';
        compatSearch.style.transition='';
      }
      if(compatFitCount){
        compatFitCount.style.opacity='';
        compatFitCount.style.transition='';
      }
      finishHeaderCrossfade();
      finish();
    },compatibilityTopTransitionDuration+40);
  };
  const animateCompatibilityView=()=>{
    compatCollapsed=!compatCollapsed;
    setCompatibilityViewVisibility(compatCollapsed);
    if(!compatCollapsed)syncCompatibilityYearsLayout();
    compatScrollContainer.scrollTop=0;
  };
  compatViewToggle.addEventListener('click',animateCompatibilityView);
  const openCompatibilityCatalogRow=row=>{
    const url=row?.dataset.catalogUrl;
    if(url)window.location.href=url;
  };
  compatBody.addEventListener('click',event=>{
    const toggle=event.target.closest('[data-compat-group-toggle]');
    if(toggle){
      const key=toggle.dataset.compatGroupToggle;
      if(toggle.getAttribute('aria-expanded')==='true')compatExpandedGroups.delete(key);
      else compatExpandedGroups.add(key);
      renderCompatibility(false);
      return;
    }
    const row=event.target.closest('tr[data-catalog-url]');
    if(row)openCompatibilityCatalogRow(row);
  });
  compatBody.addEventListener('keydown',event=>{
    if(event.key!=='Enter'&&event.key!==' ')return;
    const row=event.target.closest('tr[data-catalog-url]');
    if(!row)return;
    event.preventDefault();
    openCompatibilityCatalogRow(row);
  });
  compatResults.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    compatPointerY=event.clientY;
    scheduleCompatibilityHover();
  });
  compatResults.addEventListener('pointerleave',()=>{
    compatPointerY=null;
    hideCompatibilityHover();
  });
  compatScrollContainer.addEventListener('scroll',()=>{
    scheduleCompatibilityHover();
  },{passive:true});
  window.addEventListener('resize',()=>{
    hideCompatibilityHover();
    syncCompatibilityHeaderPhoto();
    syncCompatibilityStickyOffset();
    syncCompatibilityYearsLayout();
    updateMachineSuggestionFades();
    if(detailModal.open)renderCompatibility(false);
  });
  detailModal.addEventListener('close',()=>{
    document.body.classList.remove('compat-open');
    compatPointerY=null;
    hideCompatibilityHover();
    compatBody.replaceChildren();
    compatSummary.replaceChildren();
    const focusTarget=compatTrigger&&document.contains(compatTrigger)?compatTrigger:input;
    requestAnimationFrame(()=>focusTarget?.focus({preventScroll:true}));
    compatTrigger=null;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&detailModal.open)closeDetailModal();
  });
  modeTags.forEach(tag=>tag.addEventListener('click',()=>{
    const nextMode=tag.dataset.searchMode;
    searchModeLocked=true;
    if (nextMode !== searchMode) requestCatalogSuggestions.cancel();
    if(nextMode!==searchMode)clearSuggestions();
    const previousMode=searchMode;
    setSearchMode(nextMode);
    if(previousMode!==nextMode){
      input.value='';
      syncState();
    }
    if(nextMode==='machine'){
      selectedMachineBrand='';
      selectedMachineModel='';
      renderMachineSuggestions();
      return;
    }
    if(nextMode==='engine'){
      renderEngineSuggestions();
      return;
    }
    if(input.value)requestCatalogSuggestions(input.value);
    else resetAnimation();
  }));
  input.addEventListener('input',()=>{
    normalizeInput();
    selectedMachineModel='';
    const normalized=input.value.trim().toLocaleUpperCase('ru');
    if(!searchModeLocked){
      const detectedMode=detectSearchMode(input.value,searchMode);
      if(detectedMode!==searchMode){
        searchModeLocked=true;
        setSearchMode(detectedMode);
      }
    }
    if(searchMode==='machine'){
      const exactBrand=machineBrands.find(brand=>brand===normalized);
      if(exactBrand){
        selectedMachineBrand=exactBrand;
      }else if(selectedMachineBrand&&normalized!==selectedMachineBrand&&!normalized.startsWith(`${selectedMachineBrand} `)){
        selectedMachineBrand='';
      }
    }
    syncState();
    requestCatalogSuggestions(input.value);
  });
  input.addEventListener('focus',()=>{
    if(searchMode==='machine')renderMachineSuggestions();
    else if(searchMode==='engine')renderEngineSuggestions();
  });
  input.addEventListener('blur',event=>{
    if(searchMode==='machine'&&!window.matchMedia('(max-width:650px)').matches&&!suggestions.contains(event.relatedTarget))hideMachineSuggestions();
  });
  suggestions.addEventListener('focusout',event=>{
    if(searchMode==='machine'&&!window.matchMedia('(max-width:650px)').matches&&event.relatedTarget!==input&&!suggestions.contains(event.relatedTarget))hideMachineSuggestions();
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&openEnterSuggestion()){
      event.preventDefault();
      return;
    }
    if(event.key==='Escape'){
      input.value='';
      syncState();
      requestCatalogSuggestions.cancel();
      input.blur();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (isMenuSearch && input.value.trim()) {
      const query = new URLSearchParams({ q: input.value.trim(), mode: searchMode });
      sendMenuMessage('mk-menu-search-navigate', { url: `catalog-groups.third.html?${query}` });
    }
  });
  const initialQuery=initialSearchParams.get('q')?.trim()||'';
  if(initialSearchParams.has('vehicleId')){
    activatePartsResults(window.location.href);
  }else if(initialQuery){
    input.value=initialQuery;
    if(!hasExplicitSearchMode){
      const detectedMode=detectSearchMode(initialQuery,searchMode);
      if(detectedMode!==searchMode){
        searchMode=detectedMode;
        searchModeLocked=true;
      }
    }
    setSearchMode(searchMode);
    syncState();
    requestCatalogSuggestions(initialQuery);
  }else{
    setSearchMode(searchMode);
    syncState();
    if (apiCatalog && input.value.trim()) input.dispatchEvent(new Event('input'));
    else if (document.activeElement === input && searchMode === 'machine') renderMachineSuggestions();
    else if (searchMode === 'engine') renderEngineSuggestions();
  }
}
