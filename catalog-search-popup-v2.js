(function(){
  const form=document.querySelector('#catalog-search-form');
  const input=document.querySelector('#catalog-search-input');
  const placeholder=document.querySelector('.search-input-placeholder');
  const contextualPlaceholder=document.querySelector('.search-input-ghost');
  const modeTags=[...document.querySelectorAll('[data-search-mode]')];
  const suggestions=document.querySelector('#search-suggestions');
  const detailModal=document.querySelector('#compat-dialog');
  if(!form||!input||!placeholder||!contextualPlaceholder||!modeTags.length||!suggestions||!detailModal)return;

  const initialSearchParams=new URLSearchParams(window.location.search);
  const initialSearchMode=['part','machine','engine'].includes(initialSearchParams.get('mode'))?initialSearchParams.get('mode'):'part';
  let searchMode=initialSearchMode;
  const machinePrefixes=['AU','VO','VW','BM','TO','FO','ME','SK','KI','HY','RE','PE','CI','OP','MA','HO','NI','LE','CH','PO','JA','JE','LA','MI','SU','TE','SA','SE','DA','FI','GE','HA','IN','IS','IZ','GA','DO','DS','EX','FA','FE','AL','AR','AS','BE','BU','CA','DE','LI','LO','MA','MO','RO','TA','TR','TV','ZA'];
  const enginePrefixes=['CM','BK','BW','CD','CC','AX'];
  const russianBrandAliases=new Map([
    ['БМВ','BMW'],['АУДИ','AUDI'],['ФОЛЬКСВАГЕН','VOLKSWAGEN'],['ВОЛЬВО','VOLVO'],['МЕРСЕДЕС','MERCEDES'],['МЕРСЕДЕС-БЕНЦ','MERCEDES-BENZ'],
    ['НИССАН','NISSAN'],['ТОЙОТА','TOYOTA'],['ФОРД','FORD'],['КИА','KIA'],['ХЕНДАЙ','HYUNDAI'],['ХЕНДЭЙ','HYUNDAI'],['РЕНО','RENAULT'],
    ['ПЕЖО','PEUGEOT'],['СИТРОЕН','CITROEN'],['ОПЕЛЬ','OPEL'],['МАЗДА','MAZDA'],['ХОНДА','HONDA'],['ЛЕКСУС','LEXUS'],['ШКОДА','SKODA'],
    ['ПОРШЕ','PORSCHE'],['ЯГУАР','JAGUAR'],['ДЖИП','JEEP'],['ЛАДА','LADA'],['МИЦУБИСИ','MITSUBISHI'],['СУБАРУ','SUBARU'],['СУЗУКИ','SUZUKI'],
    ['ТЕСЛА','TESLA'],['СААБ','SAAB'],['СЕАТ','SEAT'],['ДАЧИЯ','DACIA'],['ФИАТ','FIAT'],['ДЖИЛИ','GEELY'],['ЧЕРИ','CHERY']
  ]);

  const setSearchMode=mode=>{
    searchMode=mode;
    modeTags.forEach(tag=>{
      const isActive=tag.dataset.searchMode===searchMode;
      tag.classList.toggle('is-active',isActive);
      tag.setAttribute('aria-selected',String(isActive));
    });
  };

  const detectSearchMode=value=>{
    const raw=value.trim();
    const compact=raw.toLocaleUpperCase('ru').replace(/[\s-]+/g,'');
    if(compact.length<2)return searchMode;
    if(/^\d{2}/.test(compact))return 'part';

    const upper=raw.toLocaleUpperCase('ru');
    if(machinePrefixes.some(prefix=>compact.startsWith(prefix)))return 'machine';
    if(enginePrefixes.some(prefix=>compact.startsWith(prefix)))return 'engine';
    if(compact.length>=3&&/^[A-ZА-ЯЁ0-9]+$/.test(compact)&&/[A-ZА-ЯЁ]/.test(compact))return 'engine';
    if(/\s/.test(upper)&&/^[A-ZА-ЯЁ]/.test(upper))return 'machine';
    return searchMode;
  };

  const placeholderValuesByMode={
    part:['77A2281','77AP198','77A2696','77A2281'],
    machine:['AUDI A1 SPORTBACK (8XA, 8XF)','VOLKSWAGEN PASSAT B8 (3G2, 3G5)','BMW 3 SERIES (F30, F31)','NISSAN QASHQAI (J10, J11)','TOYOTA CAMRY (XV70)','FORD FOCUS (III, IV)','MERCEDES-BENZ E-CLASS (W213)','KIA SPORTAGE (QL, NQ5)','HYUNDAI TUCSON (TL, NX4)','PORSCHE CAYENNE (9YA, 9YB)','JAGUAR XE (X760)','JEEP GRAND CHEROKEE (WK2)','LADA VESTA (GFL)','MITSUBISHI OUTLANDER (III)','SUBARU FORESTER (SJ, SK)','TESLA MODEL 3','SAAB 9-3 (YS3F)','SEAT LEON (5F)','DACIA DUSTER (HM)','FIAT DUCATO (250)','GEELY ATLAS (NL-3)','HONDA CIVIC (X)','MAZDA CX-5 (KE, KF)','OPEL ASTRA K','PEUGEOT 308 (II)','RENAULT DUSTER (HS)','SKODA OCTAVIA (A7, A8)','SUZUKI VITARA (LY)','VOLVO XC60 (II)'],
    engine:['CMTA','BKS','BWA','CDAA','CCTA']
  };
  const partSuggestionRows=[
    {value:'77AP198',description:'Комплект установочный барабанных колодок',group:'Комплект установочный барабанных колодок',sku:'77AP198',image:'assets/catalog/generated-drum-shoes.png'},
    {value:'77A2638',description:'Ремкомплект главного тормозного цилиндра',group:'Ремкомплект главного тормозного цилиндра',sku:'77A2638',image:'assets/catalog/generated-drum-shoes.png'},
    {value:'77A2696',description:'Ремкомплект главного тормозного цилиндра',group:'Ремкомплект главного тормозного цилиндра',sku:'77A2696',image:'assets/catalog/generated-drum-shoes.png'},
    {value:'77A2281',description:'Ремкомплект главного тормозного цилиндра',group:'Ремкомплект главного тормозного цилиндра',sku:'77A2281',image:'assets/catalog/product-10.png'}
  ];
  // Prefixes from the product-group sheet. The public catalog tip endpoint
  // returns article numbers, while the sheet supplies the product group.
  const catalogGroupPrefixes=[
    ['77BPK','Поршни в сборе с кольцами'],
    ['77BGS','Сальник'],
    ['77BSV','Маслосъёмные колпачки'],
    ['77BCH','Головки блока цилиндра'],
    ['77BPG','Поршни и кольца'],
    ['77B0','Ремкомплект цепей ГРМ'],
    ['77BTC','Цепи ГРМ'],
    ['77BTG','Направляющие цепи ГРМ'],
    ['77BF','Фазорегулятор'],
    ['77A','Ремкомплект тормозной системы'],
    ['77R','Рулевая рейка'],
    ['77RP','Насос ГУР'],
    ['77BCV','Клапан VVTi'],
    ['77BO','Масляные насосы'],
    ['77BG','Комплект прокладок'],
    ['77BV','Клапаны'],
    ['77BCM','Распредвал'],
    ['77SP','Свечи зажигания'],
    ['77IC','Катушки зажигания'],
    ['77FP','Топливный насос'],
    ['77AL','Генераторы'],
    ['77ST','Стартеры'],
    ['77TBK','Комплекты ремней ГРМ'],
    ['77ES','Электронные датчики'],
    ['77MS','Механические датчики'],
    ['77SC','Подрулевые переключатели'],
    ['77ID','Регуляторы холостого хода'],
    ['77ASC','Комплектующие стартеров и генераторов'],
    ['77TH','Термостаты'],
    ['77ASP','Электропривод стояночного тормоза'],
    ['77AC','Цилиндр тормозной главный'],
    ['77IBR','Резисторы'],
    ['77WPE','Электрические водяные насосы'],
    ['77WM','Моторчики стеклоочистителя'],
    ['77FR','Вентилятор системы охлаждения'],
    ['77AR','Скобы суппорта'],
    ['77KLO','Замки'],
    ['77SWB','Ступицы'],
    ['77SDS','Вал привода в сборе'],
    ['77SCJ','ШРУСы внутренние и наружные'],
    ['77ADC','Кожухи тормозных дисков'],
    ['77BVC','Крышки клапанные'],
    ['77BVG','Направляющая клапана'],
    ['77PS','Клипсы'],
    ['77AH','Шланг тормозной'],
    ['77ABS','Колодки тормозные барабанные'],
    ['77EWS','Датчики ABS'],
    ['77DBR','Ролик обводной приводного ремня'],
    ['77DBT','Ролик натяжной приводного ремня'],
    ['77TBR','Ролик обводной ремня ГРМ'],
    ['77TBT','Ролик натяжной ремня ГРМ'],
    ['77ABD','Диск тормозной'],
    ['77ABDR','Барабан тормозной'],
    ['77TUR','Турбокомпрессоры'],
    ['77ABP','Колодки тормозные дисковые'],
    ['77SCA','Рычаги подвески'],
    ['77IB','Вентиляторы отопителя']
  ];
  const catalogGroupImages={
    'Генераторы':'assets/catalog/generated-alternator.png',
    'Комплектующие стартеров и генераторов':'assets/catalog/generated-starter-alternator-components.png',
    'Электропривод стояночного тормоза':'assets/catalog/generated-parking-brake-actuator.png',
    'Цилиндр тормозной главный':'assets/catalog/generated-master-cylinder.png',
    'Скобы суппорта':'assets/catalog/product-09.png',
    'Кожухи тормозных дисков':'assets/catalog/generated-brake-dust-shield.png',
    'Шланг тормозной':'assets/catalog/generated-brake-hose.png',
    'Колодки тормозные барабанные':'assets/catalog/generated-drum-shoes.png',
    'Диск тормозной':'assets/catalog/generated-disc.png',
    'Барабан тормозной':'assets/catalog/generated-brake-drum.png',
    'Колодки тормозные дисковые':'assets/catalog/generated-disc-pads.png',
    'Ремкомплект тормозной системы':'assets/catalog/product-10.png',
    'Электрические водяные насосы':'assets/catalog/generated-water-pump.png',
    'Термостаты':'assets/catalog/generated-thermostat.png',
    'Вентилятор системы охлаждения':'assets/catalog/generated-fan.png',
    'Масляные насосы':'assets/catalog/product-04.png',
    'Комплекты ремней ГРМ':'assets/catalog/generated-timing-belt-kit.png',
    'Цепи ГРМ':'assets/catalog/generated-timing-chain-kit.png',
    'Ремкомплект цепей ГРМ':'assets/catalog/product-01.png',
    'Направляющие цепи ГРМ':'assets/catalog/generated-timing-chain-guides.png',
    'Распредвал':'assets/catalog/generated-camshaft.png',
    'Фазорегулятор':'assets/catalog/product-02.png',
    'Клапан VVTi':'assets/catalog/product-03.png',
    'Ролик натяжной ремня ГРМ':'assets/catalog/generated-timing-belt-tensioner.png',
    'Ролик обводной ремня ГРМ':'assets/catalog/generated-timing-belt-idler.png',
    'Ролик натяжной приводного ремня':'assets/catalog/generated-timing-belt-tensioner.png',
    'Ролик обводной приводного ремня':'assets/catalog/generated-timing-belt-idler.png',
    'Головки блока цилиндра':'assets/catalog/generated-cylinder-head.png',
    'Крышки клапанные':'assets/catalog/generated-valve-cover.png',
    'Клапаны':'assets/catalog/product-07.png',
    'Направляющая клапана':'assets/catalog/generated-valve-guides.png',
    'Поршни и кольца':'assets/catalog/generated-pistons-rings.png',
    'Поршни в сборе с кольцами':'assets/catalog/generated-piston-assembly.png',
    'Комплект прокладок':'assets/catalog/product-08.png',
    'Сальник':'assets/catalog/generated-oil-seal.png',
    'Турбокомпрессоры':'assets/catalog/generated-turbocharger.png',
    'Свечи зажигания':'assets/catalog/generated-spark-plugs.png',
    'Катушки зажигания':'assets/catalog/product-12.png',
    'Рулевая рейка':'assets/catalog/product-05.png',
    'Насос ГУР':'assets/catalog/product-06.png',
    'Вал привода в сборе':'assets/catalog/generated-cv-hub.png',
    'ШРУСы внутренние и наружные':'assets/catalog/generated-cv-joint.png',
    'Ступицы':'assets/catalog/generated-wheel-hub.png',
    'Клипсы':'assets/catalog/generated-clips.png',
    'Замки':'assets/catalog/generated-lock.png',
    'Моторчики стеклоочистителя':'assets/catalog/generated-wiper-motor.png'
  };
  const getCatalogGroupImage=group=>catalogGroupImages[group]||'';
  const catalogProductImageOverrides={
    '77A2281':'assets/catalog/product-10.png'
  };
  const catalogData=window.masterkitCatalogData||{};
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
    const applicability=window.masterkitApplicabilityData||{};
    Object.values(applicability).forEach(rowsForPart=>{
      if(!Array.isArray(rowsForPart))return;
      rowsForPart.forEach(row=>add(row?.[0],row?.[1]));
    });
    placeholderValuesByMode.machine.forEach(value=>{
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
  const machineBrandLabels={
    AITO:'AITO',
    BMW:'BMW',
    BYD:'BYD',
    DS:'DS',
    GAZ:'ГАЗ',
    JEEP:'Jeep',
    KIA:'Kia',
    LADA:'Lada',
    MINI:'MINI',
    SAAB:'Saab',
    UAZ:'УАЗ',
    VW:'Volkswagen'
  };
  const getMachineBrandLabel=brand=>machineBrandLabels[brand]||brand.toLocaleLowerCase('ru').replace(/(^|[\s-])\S/g,letter=>letter.toLocaleUpperCase('ru'));
  let selectedMachineBrand='';
  let selectedMachineModel='';
  let visibleMachineConfigurations=[];
  const getMachineConfigurations=(brand,model)=>{
    const normalizedBrand=String(brand||'').trim().toLocaleUpperCase('ru');
    const normalizedModel=String(model||'').trim().toLocaleUpperCase('ru');
    const rows=Object.values(window.masterkitApplicabilityData||{}).flatMap(rowsForPart=>Array.isArray(rowsForPart)?rowsForPart:[])
      .filter(row=>String(row?.[0]||'').trim().toLocaleUpperCase('ru')===normalizedBrand&&String(row?.[1]||'').trim().toLocaleUpperCase('ru')===normalizedModel)
      .map(row=>{
        const sourceModification=String(row?.[2]||'').replace(/\s+/g,' ').trim();
        const modification=sourceModification.replace(/^\([^)]*\)\s*/,'').trim();
        return {
          modification,
          bodyStyle:String(row?.[8]||'').trim()||bodyStyleFromModel(normalizedBrand,normalizedModel,sourceModification),
          dates:String(row?.[3]||'').trim(),
          engineCode:String(row?.[4]||'').trim(),
          displacement:String(row?.[5]||'').trim(),
          power:String(row?.[6]||'').trim(),
          fuel:String(row?.[7]||'').trim()
        };
      })
      .filter(row=>row.modification);
    return [...new Map(rows.map(row=>[[row.modification,row.bodyStyle,row.displacement,row.dates,row.engineCode,row.power,row.fuel].join('|'),row])).values()]
      .sort((a,b)=>a.modification.localeCompare(b.modification,'ru')||a.dates.localeCompare(b.dates,'ru'));
  };
  const getLocalProductSuggestion=(product,groupHint='')=>{
    const value=String(product?.sku||'').toLocaleUpperCase('ru');
    const description=String(product?.description||groupHint||'').trim();
    const image=getCatalogGroupImage(description)||getCatalogGroupImage(groupHint)||String(product?.localImage||'');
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
  const partPrefixSuggestions=[
    ['77A1','Ремкомплект тормозной системы'],
    ['77A2','Ремкомплект тормозной системы'],
    ['77A5','Ремкомплект тормозной системы']
  ];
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
  const getPlaceholderValues=()=>placeholderValuesByMode[searchMode]||placeholderValuesByMode.part;
  const suggestionCache=new Map();
  let catalogSuggestionValues=[];
  let catalogSuggestionItems=[];
  let catalogSuggestionCount=0;
  let suggestionLoading=false;
  let suggestionLoadingStartedAt=0;
  let suggestionLoadingToken=0;
  let suggestionTimer=0;
  let suggestionRequestId=0;
  const measureCanvas=document.createElement('canvas');
  const measureContext=measureCanvas.getContext('2d');

  const createSearchFieldMotion=({field,container,placeholderNode,ghostNode,getAnimatedValues,getGhostMatch,onInput,animate=true,placeholderText='',hidePlaceholderOnFocus=true})=>{
    let valueIndex=0;
    let characterIndex=0;
    let animationMode='typing';
    let animationTimer=0;
    const typeSpeed=54;
    const eraseFadeDuration=140;
    const holdAfterTyping=1050;
    const pauseBeforeTyping=0;
    const stop=()=>{
      if(animationTimer){
        window.clearTimeout(animationTimer);
        animationTimer=0;
      }
    };
    const updateGhost=()=>{
      const value=field.value;
      const match=getGhostMatch(value);
      if(!match){
        ghostNode.textContent='';
        ghostNode.style.transform='translateX(0)';
        ghostNode.classList.remove('is-visible');
        return;
      }
      const inputStyle=getComputedStyle(field);
      measureContext.font=`${inputStyle.fontWeight} ${inputStyle.fontSize} ${inputStyle.fontFamily}`;
      const typedWidth=measureContext.measureText(value).width;
      ghostNode.textContent=match.slice(value.length);
      ghostNode.style.transform=`translateX(${typedWidth}px)`;
      ghostNode.classList.add('is-visible');
    };
    const schedule=delay=>{
      stop();
      animationTimer=window.setTimeout(run,delay);
    };
    function run(){
      animationTimer=0;
      if(field.value||document.activeElement===field){
        placeholderNode.textContent='';
        placeholderNode.classList.remove('is-erasing');
        return;
      }
      const currentValues=getAnimatedValues();
      if(!currentValues.length)return;
      const currentValue=currentValues[valueIndex%currentValues.length];
      if(animationMode==='typing'){
        characterIndex+=1;
        placeholderNode.textContent=currentValue.slice(0,characterIndex);
        if(characterIndex>=currentValue.length){
          animationMode='holding';
          schedule(holdAfterTyping);
        }else{
          schedule(typeSpeed);
        }
        return;
      }
      if(animationMode==='holding'){
        animationMode='deleting';
        placeholderNode.classList.add('is-erasing');
        schedule(eraseFadeDuration);
        return;
      }
      placeholderNode.textContent='';
      placeholderNode.classList.remove('is-erasing');
      characterIndex=0;
      valueIndex=(valueIndex+1)%currentValues.length;
      animationMode='typing';
      schedule(pauseBeforeTyping);
    }
    const reset=()=>{
      stop();
      valueIndex=0;
      characterIndex=0;
      animationMode='typing';
      placeholderNode.textContent=animate?'':placeholderText;
      placeholderNode.classList.remove('is-erasing','is-hidden');
      if(animate)schedule(0);
    };
    const sync=()=>{
      const hasValue=Boolean(field.value);
      const isFocused=document.activeElement===field;
      container?.toggleAttribute('data-has-value',hasValue);
      updateGhost();
      if(hasValue||(isFocused&&hidePlaceholderOnFocus)){
        stop();
        placeholderNode.textContent='';
        placeholderNode.classList.remove('is-erasing');
        placeholderNode.classList.add('is-hidden');
      }else if(animate&&!animationTimer){
        reset();
      }else if(!animate){
        placeholderNode.textContent=placeholderText;
        placeholderNode.classList.remove('is-erasing');
      }
    };
    field.addEventListener('focus',sync);
    field.addEventListener('blur',sync);
    field.addEventListener('input',()=>{
      sync();
      onInput?.();
    });
    return {sync,reset,stop,updateGhost};
  };

  const mainSearchMotion=createSearchFieldMotion({
    field:input,
    container:form,
    placeholderNode:placeholder,
    ghostNode:contextualPlaceholder,
    getAnimatedValues:getPlaceholderValues,
    getGhostMatch:value=>{
      const normalizedValue=value.toLocaleUpperCase('ru');
      const sourceValues=value.length>=3?catalogSuggestionValues:getPlaceholderValues();
      return normalizedValue==='77A2'
        ? '77A2281'
        : sourceValues.find(example=>{
          const normalizedExample=example.toLocaleUpperCase('ru');
          return value.length>=2&&normalizedExample.startsWith(normalizedValue)&&example.length>value.length;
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
  const compatProductPhoto=document.querySelector('#compat-product-photo');
  const compatPhotoFrame=compatPhoto?.closest('.compat-photo-frame');
  const compatProductPhotoFrame=compatProductPhoto?.closest('.compat-photo-frame');
  const compatHeadingCopy=document.querySelector('.compat-heading-copy');
  const compatProductTitle=document.querySelector('#compat-product-title');
  const compatProductDescription=document.querySelector('#compat-product-description');
  const compatProductTags=document.querySelector('#compat-product-tags');
  const compatSpecs=document.querySelector('#compat-specs');
  const compatHoverBand=document.querySelector('#compat-hover-band');
  const compatHoverLabels=[...compatHoverBand.querySelectorAll('span')];
  const compatLabels=['Марка','Модель','Модификация','Кузов','Годы','Код двигателя','Мощность, л.с.','Топливо'];
  const applicabilityData=window.masterkitApplicabilityData||{};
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
  const knownBodyStyles={
    AUDI:{'80':'Седан','90':'Седан','100':'Седан','200':'Седан','A4':'Седан','A6':'Седан','A8':'Седан','V8':'Седан','A3':'Хетчбек','A2':'Хетчбек','COUPE':'Купе','QUATTRO':'Купе','ALLROAD':'Универсал'},
    VOLKSWAGEN:{'JETTA I':'Седан','JETTA II':'Седан','JETTA V':'Седан','JETTA VI':'Седан','VENTO':'Седан','BORA':'Седан','SANTANA':'Седан','DERBY':'Седан','POLO CLASSIC':'Седан','SHARAN':'Минивен','TOURAN':'Минивен','TOUAREG':'Внедорожник','SCIROCCO':'Купе','CORRADO':'Купе','EOS':'Кабриолет','LUPO':'Хетчбек','NEW BEETLE':'Хетчбек','GOLF PLUS':'Хетчбек'},
    SEAT:{'CORDOBA':'Седан','CORDOBA Вариатор':'Универсал','TOLEDO I':'Хетчбек','TOLEDO II':'Седан','TOLEDO III':'Минивен','IBIZA I':'Хетчбек','IBIZA II':'Хетчбек','IBIZA III':'Хетчбек','IBIZA IV':'Хетчбек','AROSA':'Хетчбек','LEON':'Хетчбек','ALHAMBRA':'Минивен','ALTEA':'Минивен','ALTEA XL':'Минивен','EXEO':'Седан'},
    SKODA:{'OCTAVIA I':'Лифтбек','OCTAVIA II':'Лифтбек','FABIA I':'Хетчбек','FABIA II':'Хетчбек','ROOMSTER':'Минивен'}
  };
  const bodyStyleFromModel=(brand,model,modification)=>{
    if(/фургон|\bvan\b|express|cargo|praktik/i.test(model))return 'Фургон';
    if(/бортовой грузовик/i.test(model))return 'Бортовой грузовик';
    if(/автобус/i.test(model))return 'Автобус';
    if(/кабриолет|cabriolet|convertible|\beos\b|pluriel/i.test(model))return 'Кабриолет';
    if(/универсал|avant|variant|turnier|grandtour|touring|kombi|combi|weekend|traveller|break|t-model|\bsw\b|\bst\b/i.test(model))return 'Универсал';
    if(/седан|chamade|classic/i.test(model))return 'Седан';
    if(/х[еэ]тчб[еэ]к|hatchback|sportback|compact/i.test(model))return 'Хетчбек';
    if(/минивен|scenic|galaxy|sharan|alhambra|touran|espace|lodgy|zafira/i.test(model))return 'Минивен';
    if(/лифтбек/i.test(model))return 'Лифтбек';
    if(/купе|coupe|coach|spider|roadster/i.test(model))return 'Купе';
    if(/пикап|pick.?up/i.test(model))return 'Пикап';
    if(/^GOLF\b|^POLO\b|^FOX$|^IBIZA\b/i.test(model))return 'Хетчбек';
    if(brand==='VOLKSWAGEN'&&model==='PASSAT')return /^\((?:32|32B)\)/.test(modification)?'Хетчбек':'Седан';
    return knownBodyStyles[brand]?.[model]||'';
  };
  const displayCompatibilityRow=([brand,model,modification,dates,engineCode,displacement,power,fuel,sourceBodyStyle])=>{
    const modelValue=String(model??'').replace(/\s+/g,' ').trim();
    const bodyStyle=sourceBodyStyle||bodyStyleFromModel(brand,modelValue,modification);
    const value=String(modification??'').replace(/\s+/g,' ').trim();
    const completeCode=value.match(/^(\([^)]*\))(?:\s+(.*))?$/);
    if(completeCode)return [brand,`${modelValue} ${completeCode[1]}`.trim(),completeCode[2]||'',bodyStyle,dates,engineCode,power,fuel];
    const incompleteCode=value.match(/^(\([^)]*?)\s+(\d+[.,]\d+\b.*)$/);
    if(incompleteCode){
      const code=`${incompleteCode[1].replace(/[,\s]+$/,'')}…)`;
      return [brand,`${modelValue} ${code}`.trim(),incompleteCode[2],bodyStyle,dates,engineCode,power,fuel];
    }
    return [brand,modelValue,modification,bodyStyle,dates,engineCode,power,fuel];
  };
  const parseFit=fit=>{
    const parts=String(fit||'').trim().split(/\s+/).filter(Boolean);
    if(!parts.length)return null;
    const brand=parts.shift();
    const codeIndex=parts.findIndex(part=>part.startsWith('('));
    if(codeIndex<0)return [brand,parts.shift()||'',parts.join(' '),'','','','',''];
    const model=parts.splice(0,codeIndex+1).join(' ');
    return [brand,model,parts.join(' '),'','','','',''];
  };
  localCatalogProducts.forEach(product=>{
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
  const compatEngineMarkup=value=>String(value??'').split(',').map((code,index,codes)=>`<span class="compat-engine-code">${escapeHtml(code)}${index<codes.length-1?',':''}</span>`).join('');
  const compatKey=(...parts)=>JSON.stringify(parts);
  const compatGroupKey=(brand,model)=>compatKey(brand,model);
  const compatibilityVehicleId=(brand,model,modification)=>[brand,model,modification].filter(Boolean).join(' ').toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
  const compatibilityCatalogUrl=row=>{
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
      .filter(row=>row.join(' ').toLocaleLowerCase('ru').includes(compatQuery.value.trim().toLocaleLowerCase('ru')))
      .map(displayCompatibilityRow);
    if(compatFitCount)compatFitCount.textContent=rows.length
      ? `Подходит для ${rows.length} ${rows.length===1?'автомобиля':'автомобилей'}`
      : 'Совместимость не найдена';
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
      const dataCells=row.slice(2).map((value,offset)=>{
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
    compatTrigger=trigger||document.activeElement;
    activeDetailValue=String(value||'').toLocaleUpperCase('ru');
    const localProduct=localProductsBySku.get(activeDetailValue);
    const detailDescription=localProduct?.description||title||'';
    document.querySelector('#compat-title').textContent=value;
    document.querySelector('#compat-description').textContent=detailDescription;
    if(compatProductTitle)compatProductTitle.textContent=value;
    if(compatProductDescription)compatProductDescription.textContent=detailDescription;
    renderCompatibilityHeader(localProduct,title);
    const detailImage=catalogProductImageOverrides[activeDetailValue]||localProduct?.localImage||image||'demo-parts-photo.png';
    compatPhoto.src=detailImage;
    if(compatProductPhoto)compatProductPhoto.src=detailImage;
    compatQuery.value='';
    compatCollapsed=false;
    compatExpandedGroups.clear();
    setCompatibilityHeaderVariant('product',false);
    window.clearTimeout(compatScrollSwitchTimer);
    compatScrollSwitchTimer=null;
    compatLastScrollTop=0;
    compatSearchMotion.reset();
    renderCompatibility();
    detailModal.showModal();
    requestAnimationFrame(syncCompatibilityStickyOffset);
    syncCompatibilityHeaderPhoto();
    document.body.classList.add('compat-open');
    compatQuery.focus({preventScroll:true});
  };
  const closeDetailModal=()=>{
    if(detailModal.open)detailModal.close();
  };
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
  const suggestionMinimum=()=>searchMode==='engine'?2:3;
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
      const hasOverflow=maxScroll>1;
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
    const rows=configurations.map((configuration,index)=>{
      const repeatedModification=index>0&&configurations[index-1].modification===configuration.modification;
      const hasFollowingModification=index<configurations.length-1&&configurations[index+1].modification===configuration.modification;
      const modificationCell=repeatedModification
        ? '<span class="machine-configurations-cell machine-configurations-modification" role="cell" aria-hidden="true"></span>'
        : `<span class="machine-configurations-cell machine-configurations-modification" role="cell">${escapeHtml(configuration.modification)}</span>`;
      return `<button class="machine-configurations-row mk-machine-row mk-machine-row--configuration mk-search-configurations__row${repeatedModification?' is-modification-continuation':''}${hasFollowingModification?' is-modification-group-start':''}" role="row" type="button" data-machine-configuration="${index}">${modificationCell}<span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.bodyStyle||'—')}</span><span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.dates||'—')}</span><span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.displacement||'—')}</span><span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.engineCode||'—')}</span><span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.power||'—')}</span><span class="machine-configurations-cell mk-machine-row__cell mk-search-configurations__cell" role="cell">${escapeHtml(configuration.fuel||'—')}</span></button>`;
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
  const renderMachineSuggestions=({animate=false,preserveBrandScrollTop=null,animateSelectedBrand=false}={})=>{
    suggestions.classList.add('is-machine-suggestions');
    if(!input.matches(':focus')){
      hideMachineSuggestions();
      return;
    }
    if(suggestionLoading){
      suggestions.hidden=false;
      if(!suggestions.querySelector('.search-suggestions-loader')){
        suggestionContentSwapToken+=1;
        suggestions.innerHTML=suggestionLoader();
      }
      return;
    }
    if(selectedMachineModel){
      renderMachineConfigurations();
      return;
    }
    const query=input.value.trim().toLocaleUpperCase('ru');
    const brandQuery=selectedMachineBrand?'':query;
    const visibleBrands=machineBrands.filter(brand=>!brandQuery||brand.startsWith(brandQuery)).slice(0,40);
    const brandsMarkup=visibleBrands.map(brand=>machineSuggestionButton(getMachineBrandLabel(brand),'brand',brand===selectedMachineBrand,brand)).join('');
    if(!selectedMachineBrand){
      suggestions.hidden=false;
      renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout is-brands-only"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${brandsMarkup||'<p class="search-suggestion-empty">Марка не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,false,()=>updateMachineSuggestionLayout(preserveBrandScrollTop));
      return;
    }
    const models=(machineModelsByBrand.get(selectedMachineBrand)||[]).filter(item=>{
      const modelQuery=query===selectedMachineBrand?'' : query.replace(new RegExp(`^${selectedMachineBrand}\\s*`,'i'),'').trim();
      return !modelQuery||item.label.toLocaleUpperCase('ru').startsWith(modelQuery);
    }).slice(0,40);
    const modelMarkup=models.map(item=>machineSuggestionButton(item.label,'model')).join('');
    suggestions.hidden=false;
    renderSuggestionContent(`<div class="mk-vehicle-picker machine-suggestion-layout has-selected-brand"><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Марка</p><div class="machine-suggestion-list">${machineBrands.map(brand=>machineSuggestionButton(getMachineBrandLabel(brand),'brand',brand===selectedMachineBrand,brand)).join('')}</div></div>${machineSuggestionScrollMarkup}</div></section><section class="machine-suggestion-column"><div class="machine-suggestion-scroll-shell"><div class="machine-suggestion-scroll-frame"><p class="search-suggestions-note machine-suggestion-label">Модель</p><div class="machine-suggestion-list">${modelMarkup||'<p class="search-suggestion-empty">Модель не найдена</p>'}</div></div>${machineSuggestionScrollMarkup}</div></section></div>`,false,()=>updateMachineSuggestionLayout(preserveBrandScrollTop,animateSelectedBrand));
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

    if(!catalogSuggestionItems.length){
      renderSuggestionContent('<p class="search-suggestion-empty">Ничего не найдено</p>',animate);
      return;
    }

    const note=formatSuggestionCount();
    const groups=[];
    const displayItems=getDisplaySuggestionItems(catalogSuggestionItems);
    displayItems.forEach(item=>{
      const value=String(item.value||'');
      // The public tip endpoint often returns only the article number.
      // Do not invent a product group for such results.
      const title=getSuggestionGroup(item);
      let group=groups.find(candidate=>candidate.title===title);
      if(!group){
        group={title,image:item.image||'',items:[]};
        groups.push(group);
      }
      const itemMeta=searchMode==='part'
        ? String(item.sku||value)
        : item.type==='motorCode'
          ? 'Код двигателя'
          : String(item.label||item.meta||item.model||value);
      group.items.push({value,meta:itemMeta});
    });
    const rows=groups.map(group=>{
      const items=group.items.map((item,index)=>`<div class="search-suggestion-row mk-search-suggestion-row" data-suggestion-value="${escapeHtml(item.value)}" data-suggestion-title="${escapeHtml(group.title)}" data-suggestion-image="${escapeHtml(group.image||'')}">${index===0?`<span class="search-suggestion-thumb mk-search-suggestion__media${group.image?'':' is-empty'}">${group.image?`<img src="${escapeHtml(group.image)}" alt="">`:''}</span><span class="search-suggestion-title mk-search-suggestion__title">${escapeHtml(group.title)}</span>`:'<span class="search-suggestion-spacer" aria-hidden="true"></span><span class="search-suggestion-spacer" aria-hidden="true"></span>'}<button class="search-suggestion-code mk-search-suggestion__code" type="button" data-suggestion-value="${escapeHtml(item.value)}" data-suggestion-title="${escapeHtml(group.title)}" data-suggestion-image="${escapeHtml(group.image||'')}">${escapeHtml(item.meta)}</button></div>`).join('');
      return `<div class="search-suggestion-group mk-search-suggestion-group"><div class="search-suggestion-rows mk-search-suggestion-list${group.items.length>3?' has-overflow':''}">${items}</div></div>`;
    }).join('');
    renderSuggestionContent(`<p class="search-suggestions-note">${note}</p><div class="search-suggestion-list">${rows}</div>`,animate);
  };
  const getEnterSuggestion=()=>{
    const normalizedQuery=input.value.trim().toLocaleUpperCase('ru');
    if(!normalizedQuery)return null;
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
          script.onload=resolve;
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
    const vehicleId=[selectedMachineBrand,selectedMachineModel,configuration.modification].join(' ').toLocaleLowerCase('ru').replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,'');
    const params=new URLSearchParams({vehicleId,make:selectedMachineBrand,model:selectedMachineModel,modification:configuration.modification,dates:configuration.dates,engine:configuration.engineCode,power:configuration.power,fuel:configuration.fuel});
    activatePartsResults(`masterkit-parts-catalog.html?${params.toString()}`);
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
    input.value=value;
    syncState();
    suggestions.hidden=true;
    suggestions.innerHTML='';
    openDetailModal(value,getSuggestionGroup(suggestion),suggestion.image||'',input);
    return true;
  };

  const setSuggestionItems=items=>{
    const normalizedInput=input.value.trim().toLocaleUpperCase('ru');
    const hasConcreteResult=items.some(item=>item&&item.value&&item.type!=='groupPrefix'&&String(item.value).toLocaleUpperCase('ru')!==normalizedInput);
    catalogSuggestionItems=items.filter(item=>item&&item.value).filter(item=>{
      const isGroupPrefix=item.type==='groupPrefix'||isKnownCatalogPrefix(item.value);
      return !(hasConcreteResult&&isGroupPrefix);
    }).map(item=>{
      const value=String(item.value);
      const known=searchMode==='part'?partSuggestionRows.find(row=>row.value===value):null;
      const group=getSuggestionGroup(item)||known?.group||getCatalogGroupByPrefix(value);
      const description=String(item.description||item.article?.description||known?.description||'');
      const image=item.image||known?.image||getCatalogGroupImage(group);
      return {...known,...item,value,group,description,image};
    });
    catalogSuggestionValues=catalogSuggestionItems.map(item=>item.value);
    const concreteCount=catalogSuggestionItems.filter(item=>item.type!=='groupPrefix').length;
    catalogSuggestionCount=concreteCount||catalogSuggestionItems.length;
    if(searchMode==='part'&&input.value.trim().toLocaleUpperCase('ru')==='77A2')catalogSuggestionCount=56;
    updateContextualPlaceholder();
    renderSuggestions();
  };

  const requestCatalogSuggestions=query=>{
    window.clearTimeout(suggestionTimer);
    suggestionRequestId+=1;
    const requestId=suggestionRequestId;
    const normalizedQuery=query.trim().toLocaleUpperCase('ru');
    const minimumLength=searchMode==='engine'?2:3;
    const cacheKey=`${searchMode}:${normalizedQuery}`;
    const previousItems=catalogSuggestionItems;
    const canKeepPrevious=previousItems.some(item=>String(item.value||'').toLocaleUpperCase('ru').startsWith(normalizedQuery));
    if(normalizedQuery.length<minimumLength){
      setSuggestionLoading(false);
      setSuggestionItems([]);
      return;
    }
    setSuggestionLoading(true);
    window.setTimeout(()=>{
      if(requestId===suggestionRequestId&&suggestionLoading){
        setSuggestionLoading(false);
      }
    },1800);
    if(!canKeepPrevious)setSuggestionItems([]);

    const prefixMatch=searchMode==='part'?getCatalogPrefixMatch(normalizedQuery):null;
    const prefixSuggestionItems=searchMode==='part'?getCatalogPrefixSuggestionItems(normalizedQuery):[];
    const localProductRows=localCatalogProducts
      .filter(product=>String(product?.sku||'').toLocaleUpperCase('ru').startsWith(normalizedQuery))
      .map(product=>getLocalProductSuggestion(product,getCatalogGroupByPrefix(normalizedQuery)));
    const localPartRows=normalizedQuery.length>=4
      ? mergeSuggestionItems(partSuggestionRows.filter(item=>item.value.startsWith(normalizedQuery)),localProductRows)
      : [];
    const prefixFallbackItems=prefixMatch&&prefixMatch[0].length>=normalizedQuery.length&&prefixSuggestionItems.length===0&&localPartRows.length===0
      ? [{value:normalizedQuery,group:prefixMatch[1],sku:normalizedQuery,type:'groupPrefix'}]
      : [];
    const localItems=searchMode==='part'
      ? [...localPartRows,...prefixSuggestionItems,...prefixFallbackItems]
      : searchMode==='machine'
        ? getMachineSuggestionItems(normalizedQuery)
        : getPlaceholderValues().filter(example=>example.toLocaleUpperCase('ru').startsWith(normalizedQuery)).map(value=>({value,type:'motorCode'}));
    setSuggestionItems(localItems);

    const cached=suggestionCache.get(cacheKey);
    if(cached){
      setSuggestionLoading(false);
      setSuggestionItems(cached.items);
      if(cached.mode)setSearchMode(cached.mode);
      return;
    }

    suggestionTimer=window.setTimeout(()=>{
      const callbackName=`mkCatalogSuggestions_${Date.now()}_${requestId}`;
      const script=document.createElement('script');
      const cleanup=()=>{
        window.clearTimeout(script.requestTimeout);
        delete window[callbackName];
        script.remove();
      };

      window[callbackName]=payload=>{
        if(requestId!==suggestionRequestId||input.value.trim().toLocaleUpperCase('ru')!==normalizedQuery){
          cleanup();
          return;
        }
        const items=Array.isArray(payload?.result)?payload.result:[];
        const fallbackItems=catalogSuggestionItems;
        const matchedItems=items.filter(item=>{
          const value=String(item?.value||'');
          return value.length>=normalizedQuery.length&&value.toLocaleUpperCase('ru').startsWith(normalizedQuery);
        });
        const detectedMode=detectSearchMode(normalizedQuery);
        const mode=detectedMode==='machine'?'machine':items.some(item=>item.type==='motorCode')?'engine':items.length?'part':null;
        const isGroupBrowse=searchMode==='part'&&normalizedQuery.length===3&&fallbackItems.some(item=>item.type==='groupPrefix'&&item.group);
        const resolvedItems=isGroupBrowse?fallbackItems:mergeSuggestionItems(fallbackItems,matchedItems);
        setSuggestionLoading(false);
        suggestionCache.set(cacheKey,{items:resolvedItems,mode});
        setSuggestionItems(resolvedItems);
        const responseCount=[payload?.total,payload?.count,payload?.totalCount,payload?.resultCount,payload?.pagination?.total]
          .map(Number)
          .find(count=>Number.isFinite(count)&&count>=0);
        if(responseCount!==undefined&&normalizedQuery!=='77A2'){
          catalogSuggestionCount=responseCount;
          renderSuggestions();
        }
        if(mode)setSearchMode(mode);

        if(searchMode==='part'&&normalizedQuery.length===3){
          const branchCharacters='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
          const branchRequests=branchCharacters.map((character,branchIndex)=>new Promise(resolve=>{
            const branchCallback=`mkCatalogBranch_${Date.now()}_${requestId}_${branchIndex}`;
            const branchScript=document.createElement('script');
            let settled=false;
            const finish=payload=>{
              if(settled)return;
              settled=true;
              window.clearTimeout(branchScript.branchTimeout);
              delete window[branchCallback];
              branchScript.remove();
              resolve(payload||{result:[]});
            };
            window[branchCallback]=finish;
            branchScript.onerror=()=>finish({result:[]});
            branchScript.branchTimeout=window.setTimeout(()=>finish({result:[]}),2500);
            branchScript.src=`http://127.0.0.1:8766/__masterkit-suggest?q=${encodeURIComponent(normalizedQuery+character)}&mode=part&callback=${branchCallback}`;
            document.head.appendChild(branchScript);
          }));

          Promise.all(branchRequests).then(payloads=>{
            if(requestId!==suggestionRequestId||input.value.trim().toLocaleUpperCase('ru')!==normalizedQuery)return;
            const branchItems=payloads.flatMap(payload=>Array.isArray(payload?.result)?payload.result:[]);
            const dynamicPrefixes=[];
            const seenPrefixes=new Set();
            branchItems.forEach(item=>{
                const value=String(item?.value||'').toLocaleUpperCase('ru');
                const prefix=value.slice(0,normalizedQuery.length+1);
                if(!value.startsWith(normalizedQuery)||seenPrefixes.has(prefix))return;
                const matchedPrefix=getCatalogPrefixMatch(prefix)?.[0]?.toLocaleUpperCase('ru')||'';
                const isKnownBranch=matchedPrefix.length>normalizedQuery.length||partPrefixSuggestions.some(([knownPrefix])=>knownPrefix.toLocaleUpperCase('ru')===prefix);
                if(!isKnownBranch)return;
                seenPrefixes.add(prefix);
                dynamicPrefixes.push({value:prefix,group:getCatalogGroupByPrefix(prefix),sku:prefix,type:'groupPrefix'});
            });
            const isGroupBrowse=searchMode==='part'&&normalizedQuery.length===3&&catalogSuggestionItems.some(item=>item.type==='groupPrefix'&&item.group);
            const concreteItems=mergeSuggestionItems(matchedItems,branchItems).filter(item=>{
              const value=String(item?.value||'').toLocaleUpperCase('ru');
              return item.type!=='groupPrefix'&&!isKnownCatalogPrefix(value)&&value!==normalizedQuery;
            });
            const enrichedItems=isGroupBrowse
              ? (concreteItems.length?concreteItems:catalogSuggestionItems)
              : mergeSuggestionItems(catalogSuggestionItems,dynamicPrefixes);
            setSuggestionLoading(false);
            suggestionCache.set(cacheKey,{items:enrichedItems,mode});
            setSuggestionItems(enrichedItems);
            if(isGroupBrowse){
              catalogSuggestionCount=enrichedItems.length;
              renderSuggestions();
            }else if(concreteItems.length){
              catalogSuggestionCount=concreteItems.length;
              renderSuggestions();
            }
          });
        }
        cleanup();
      };

      script.onerror=()=>{
        if(requestId===suggestionRequestId){
          setSuggestionLoading(false);
          updateContextualPlaceholder();
        }
        cleanup();
      };
      const endpoint=searchMode==='machine'?'__masterkit-model-suggest':'__masterkit-suggest';
      script.src=`http://127.0.0.1:8766/${endpoint}?q=${encodeURIComponent(normalizedQuery)}&mode=${searchMode}&callback=${callbackName}`;
      document.head.appendChild(script);
      script.requestTimeout=window.setTimeout(()=>{
        if(requestId===suggestionRequestId){
          setSuggestionLoading(false);
          renderSuggestions();
        }
        cleanup();
      },2500);
    },0);
  };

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
    if(searchMode==='machine'&&event.target.closest('[data-machine-brand],[data-machine-model]'))event.preventDefault();
  });
  suggestions.addEventListener('click',event=>{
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
    if(searchMode==='machine'&&nextMode!=='machine')clearSuggestions();
    setSearchMode(nextMode);
    if(nextMode==='machine'){
      selectedMachineBrand='';
      selectedMachineModel='';
      renderMachineSuggestions();
      return;
    }
    if(input.value)requestCatalogSuggestions(input.value);
    else resetAnimation();
  }));
  input.addEventListener('input',()=>{
    normalizeInput();
    selectedMachineModel='';
    const normalized=input.value.trim().toLocaleUpperCase('ru');
    setSearchMode(detectSearchMode(input.value));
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
  });
  input.addEventListener('blur',()=>{
    if(searchMode==='machine')hideMachineSuggestions();
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&openEnterSuggestion()){
      event.preventDefault();
      return;
    }
    if(event.key==='Escape'){
      input.value='';
      syncState();
      input.blur();
    }
  });
  form.addEventListener('submit',event=>event.preventDefault());
  const initialQuery=initialSearchParams.get('q')?.trim()||'';
  if(initialSearchParams.has('vehicleId')){
    activatePartsResults(window.location.href);
  }else if(initialQuery){
    input.value=initialQuery;
    setSearchMode(searchMode);
    syncState();
    requestCatalogSuggestions(initialQuery);
  }else{
    setSearchMode(searchMode);
    syncState();
  }
})();
