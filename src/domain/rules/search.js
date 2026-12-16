import { inferBodyStyle } from './vehicles.js';

const normalizeCatalogGroupLabel = value => String(value || '')
  .toLocaleUpperCase('ru')
  .replace(/\([^)]*\)/g, '')
  .replace(/[.…]+/g, '')
  .replace(/Ё/g, 'Е')
  .replace(/\s+/g, ' ')
  .trim();

const catalogGroupPrefixAliases = new Map([
  ['ЭЛЕКТРИЧЕСКИЕ РУЛЕВЫЕ РЕЙКИ', 'РУЛЕВАЯ РЕЙКА'],
  ['НАСОСЫ ГУР', 'НАСОС ГУР'],
]);

/** Resolve a catalog card label to the canonical article prefix used by search. */
export function resolveCatalogGroupPrefix(groupName, catalogGroupPrefixes = []) {
  const normalizedName = normalizeCatalogGroupLabel(groupName);
  const lookupName = catalogGroupPrefixAliases.get(normalizedName) || normalizedName;
  const exact = catalogGroupPrefixes.find(([, label]) => normalizeCatalogGroupLabel(label) === lookupName);
  return exact?.[0] || '';
}

/** Pure extraction of existing search rules; all datasets/configuration injected. */
export function createSearchModel(catalogData, applicabilityData, config, { demo = true } = {}) {
 const { machinePrefixes, enginePrefixes, placeholderValuesByMode, catalogGroupImages, machineBrandLabels, knownBodyStyles } = config;
 const { partSuggestionRows = [], catalogGroupPrefixes = [], partPrefixSuggestions = [] } = demo ? config : {};
 const getCatalogGroupImage=group=>catalogGroupImages[group]||'';
  const detectSearchMode=(value,currentMode)=>{
    const raw=value.trim();
    const compact=raw.toLocaleUpperCase('ru').replace(/[\s-]+/g,'');
    if(compact.length<2)return currentMode;
    if(/^\d{2}/.test(compact))return 'part';

    const upper=raw.toLocaleUpperCase('ru');
    if(machinePrefixes.some(prefix=>compact.startsWith(prefix)))return 'machine';
    if(enginePrefixes.some(prefix=>compact.startsWith(prefix)))return 'engine';
    if(compact.length>=3&&/^[A-ZА-ЯЁ0-9]+$/.test(compact)&&/[A-ZА-ЯЁ]/.test(compact))return 'engine';
    if(/\s/.test(upper)&&/^[A-ZА-ЯЁ]/.test(upper))return 'machine';
    return currentMode;
  };


  const bodyStyleFromModel = (brand, model, modification) =>
    demo ? inferBodyStyle(brand, model, modification, knownBodyStyles) : '';

  const localCatalogProducts=(Array.isArray(catalogData.groups)?catalogData.groups:[]).flatMap(group=>Array.isArray(group.products)?group.products:[]);
  const localProductsBySku=new Map(localCatalogProducts.map(product=>[String(product.sku||'').toLocaleUpperCase('ru'),product]));
  const machineSuggestionRows=(()=>{
    const seen=new Set();
    const rows=[];
    const add=(brand,model)=>{
      const normalizedBrand=String(brand||'').replace(/\s+/g,' ').trim().toLocaleUpperCase('ru');
      const normalizedModel=String(model||'').replace(/\s+/g,' ').trim();
      if(!normalizedBrand||!normalizedModel)return;
      const value=`${normalizedBrand} ${normalizedModel}`;
      const key=value.toLocaleUpperCase('ru');
      if(seen.has(key))return;
      seen.add(key);
      rows.push({value,group:normalizedBrand,label:normalizedModel,meta:normalizedModel,type:'car'});
    };
    const applicability=applicabilityData;
    Object.values(applicability).forEach(rowsForPart=>{
      if(!Array.isArray(rowsForPart))return;
      rowsForPart.forEach(row=>add(row?.make,row?.model));
    });
    if (demo) placeholderValuesByMode.machine.forEach(value=>{
      const parts=String(value).trim().split(/\s+/);
      add(parts.shift(),parts.join(' '));
    });
    return rows;
  })();
  const getMachineSuggestionItems=query=>{
    const normalized=String(query||'').trim().toLocaleUpperCase('ru');
    if(!normalized)return [];
    return machineSuggestionRows
      .filter(item=>{
        const searchable=`${item.value} ${item.label}`.toLocaleUpperCase('ru');
        return searchable.startsWith(normalized)||item.label.toLocaleUpperCase('ru').startsWith(normalized);
      })
      .sort((a,b)=>{
        const aExact=a.value.toLocaleUpperCase('ru')===normalized?0:a.value.toLocaleUpperCase('ru').startsWith(normalized)?1:2;
        const bExact=b.value.toLocaleUpperCase('ru')===normalized?0:b.value.toLocaleUpperCase('ru').startsWith(normalized)?1:2;
        return aExact-bExact||a.value.localeCompare(b.value,'ru');
      })
      .slice(0,8);
  };
  const machineBrands=[...new Set(machineSuggestionRows.map(item=>item.group))].sort((a,b)=>a.localeCompare(b,'ru'));
  const machineModelsByBrand=new Map(machineBrands.map(brand=>[
    brand,
    [...new Map(machineSuggestionRows
      .filter(item=>item.group===brand)
      .map(item=>[item.value.toLocaleUpperCase('ru'),item]))
      .values()]
      .sort((a,b)=>a.label.localeCompare(b.label,'ru'))
  ]));

  const getMachineBrandLabel=brand=>machineBrandLabels[brand]||brand.toLocaleLowerCase('ru').replace(/(^|[\s-])\S/g,letter=>letter.toLocaleUpperCase('ru'));
  const applicabilityEngineCodes=Object.values(applicabilityData).flatMap(rows=>Array.isArray(rows)?rows:[])
    .flatMap(row=>String(row?.engineCode||'').split(',').map(code=>code.trim()).filter(Boolean));
  const engineSuggestionCodes=[...new Set([
    ...applicabilityEngineCodes,
    ...(demo ? placeholderValuesByMode.engine : [])
  ])].sort((a,b)=>a.localeCompare(b,'ru'));
  const getEngineSuggestionItems=query=>{
    const normalized=String(query||'').trim().toLocaleUpperCase('ru');
    return engineSuggestionCodes
      .filter(value=>!normalized||value.toLocaleUpperCase('ru').startsWith(normalized))
      .slice(0,40)
      .map(value=>({value,type:'motorCode',group:'Коды двигателей',meta:'Код двигателя'}));
  };
  const machineKey = (brand, model) => JSON.stringify([brand, model].map(value =>
    String(value || '').trim().toLocaleUpperCase('ru')));
  const configurationsByModel = new Map();
  for (const rows of Object.values(applicabilityData)) {
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      const key = machineKey(row?.make, row?.model);
      if (!configurationsByModel.has(key)) configurationsByModel.set(key, []);
      configurationsByModel.get(key).push(row);
    }
  }

  const getMachineConfigurations = (brand, model) => {
    const key = machineKey(brand, model);
    const [normalizedBrand, normalizedModel] = JSON.parse(key);
    const rows = (configurationsByModel.get(key) ?? []).map(row => {
        const sourceModification=String(row?.modification||'').replace(/\s+/g,' ').trim();
        const modification=sourceModification.replace(/^\([^)]*\)\s*/,'').trim();
        return {
          ...(row?.vehicleId ? { vehicleId: row.vehicleId } : {}),
          modification,
          bodyStyle:String(row?.bodyStyle||'').trim()||bodyStyleFromModel(normalizedBrand,normalizedModel,sourceModification),
          dates:String(row?.dates||'').trim(),
          engineCode:String(row?.engineCode||'').trim(),
          displacement:String(row?.displacement||'').trim(),
          power:String(row?.powerHp||'').trim(),
          fuel:String(row?.fuel||'').trim()
        };
      })
      .filter(row => row.modification || row.vehicleId);
    return [...new Map(rows.map(row => [
      row.vehicleId ?? [row.modification, row.bodyStyle, row.displacement, row.dates, row.engineCode, row.power, row.fuel].join('|'),
      row,
    ])).values()]
      .sort((a,b)=>a.modification.localeCompare(b.modification,'ru')||a.dates.localeCompare(b.dates,'ru'));
  };
  const getLocalProductSuggestion=(product,groupHint='')=>{
    const value=String(product?.sku||'').toLocaleUpperCase('ru');
    const description=String(product?.description||groupHint||'').trim();
    const image = demo
      ? getCatalogGroupImage(description) || getCatalogGroupImage(groupHint) || String(product?.localImage || '')
      : product?.localImage || product?.image || '';
    return {value,description,group:description,sku:value,image,type:'article'};
  };
  const getCatalogGroupArticleExamples=prefix=>{
    const normalized=String(prefix||'').toLocaleUpperCase('ru');
    return localCatalogProducts
      .filter(product=>String(product?.sku||'').toLocaleUpperCase('ru').startsWith(normalized))
      .map(product=>String(product.sku).toLocaleUpperCase('ru'))
      .filter((value,index,values)=>values.indexOf(value)===index)
      .slice(0,6);
  };
  const getCatalogPrefixMatch=value=>{
    const normalized=String(value||'').toLocaleUpperCase('ru');
    return catalogGroupPrefixes
      .filter(([prefix])=>normalized.startsWith(prefix.toLocaleUpperCase('ru')))
      .sort((a,b)=>b[0].length-a[0].length)[0];
  };

  const getCatalogPrefixSuggestionItems=query=>{
    const normalized=String(query||'').toLocaleUpperCase('ru');
    const prefixes=[...catalogGroupPrefixes,...partPrefixSuggestions];
    const seen=new Set();
    return prefixes
      .filter(([prefix])=>{
        const normalizedPrefix=prefix.toLocaleUpperCase('ru');
        if(!normalizedPrefix.startsWith(normalized)||normalizedPrefix===normalized||seen.has(normalizedPrefix))return false;
        seen.add(normalizedPrefix);
        return true;
      })
      .map(([value,group])=>({value,group,sku:value,type:'groupPrefix'}));
  };
  const isKnownCatalogPrefix=value=>{
    const normalized=String(value||'').toLocaleUpperCase('ru');
    return [...catalogGroupPrefixes,...partPrefixSuggestions].some(([prefix])=>prefix.toLocaleUpperCase('ru')===normalized);
  };
  const mergeSuggestionItems=(...lists)=>{
    const seen=new Set();
    return lists.flat().filter(item=>{
      const value=String(item?.value||'');
      if(!value||seen.has(value))return false;
      seen.add(value);
      return true;
    });
  };
  const getCatalogGroupByPrefix=value=>getCatalogPrefixMatch(value)?.[1]||'';

  const getSuggestionGroup=item=>String(
    item.group||
    item.groupName||
    item.goodsGroupName||
    item.article?.group||
    item.article?.groupName||
    item.article?.goodsGroupName||
    item.description||
    item.article?.description||
    item.label||
    ''
  ).trim();
  const getDisplaySuggestionItems=items=>items.flatMap(item=>{
    if(item.type!=='groupPrefix')return [item];
    const examples=getCatalogGroupArticleExamples(item.value);
    if(!examples.length){
      return [{...item,value:String(item.value||'').toLocaleUpperCase('ru'),sku:String(item.sku||item.value||'').toLocaleUpperCase('ru'),type:'article'}];
    }
    return examples.map(value=>{
      const product=localProductsBySku.get(String(value).toLocaleUpperCase('ru'));
      return product?getLocalProductSuggestion(product,item.group):{...item,value,sku:value,type:'article'};
    });
  });

 const suggest = ({query,mode}) => {
  const normalizedQuery=query.trim().toLocaleUpperCase('ru');
  if(normalizedQuery.length<(mode==='engine'?1:3))return [];
  if(mode==='machine')return getMachineSuggestionItems(normalizedQuery);
  if(mode==='engine')return getEngineSuggestionItems(normalizedQuery);
  const prefixMatch=getCatalogPrefixMatch(normalizedQuery);
  const prefixSuggestions=getCatalogPrefixSuggestionItems(normalizedQuery);
  const products=localCatalogProducts.filter(product=>String(product.sku).toLocaleUpperCase('ru').startsWith(normalizedQuery)).map(product=>getLocalProductSuggestion(product,getCatalogGroupByPrefix(normalizedQuery)));
  const partRows=normalizedQuery.length>=4?mergeSuggestionItems(partSuggestionRows.filter(item=>item.value.startsWith(normalizedQuery)),products):[];
  const fallback=prefixMatch&&prefixMatch[0].length>=normalizedQuery.length&&prefixSuggestions.length===0&&partRows.length===0?[{value:normalizedQuery,group:prefixMatch[1],sku:normalizedQuery,type:'groupPrefix'}]:[];
  return [...partRows,...prefixSuggestions,...fallback];
 };
 return {localCatalogProducts,localProductsBySku,machineSuggestionRows,machineBrands,machineModelsByBrand,getCatalogGroupImage,getMachineSuggestionItems,getEngineSuggestionItems,getMachineBrandLabel,getMachineConfigurations,getLocalProductSuggestion,getCatalogGroupArticleExamples,getCatalogPrefixMatch,getCatalogPrefixSuggestionItems,isKnownCatalogPrefix,mergeSuggestionItems,getCatalogGroupByPrefix,bodyStyleFromModel,getSuggestionGroup,getDisplaySuggestionItems,detectSearchMode,suggest};
}
