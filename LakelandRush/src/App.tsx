/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {findArrival,travelKeys,type MapTarget} from './geo/mapTravel';
import type {WorldChunkData} from './types/game';
import { GameHUD } from './components/GameHUD';
import {GuideOverlay} from './components/GuideOverlay';
import {BusinessPanel} from './components/BusinessPanel';
import {PicnicShelf,IceCreamMenu} from './components/PicnicShelf';
import type {IceOrder} from './data/picnicCatalogue';
import {BUSINESS_PROFILES,type BusinessProfile} from './data/businessProfiles';
import {readGuideShare} from './geo/guideRouting';
import { InteractiveMapModal } from './components/InteractiveMapModal';
import { PauseAndPhotoModal } from './components/PauseAndPhotoModal';
import { ResultsModal } from './components/ResultsModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialModal } from './components/TutorialModal';
import { LAKELAND_ROUTES } from './data/routes';
import { LakelandEngine } from './engine/LakelandEngine';
import { commitRunToSaveData, loadSaveData, STORAGE_KEY } from './game/rules';
import type {
  GameSettings,
  GameState,
  HudSnapshot,
  PhotoPreset,
  RouteDefinition,
  RunResult,
  SaveData,
  WeatherPreset,
} from './types/game';

const SETTINGS_STORAGE_KEY = 'lakeland_rush_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  weather: 'clear',
  graphics: 'auto',
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.82,
  ambienceVolume: 0.6,
  muted: false,
  sensitivity: 1.0,
  touchMode: 'buttons',
  autoPilot: false,
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  combo: 1,
  comboTimer: 0,
  speedKmh: 34,
  hearts: 3,
  maxHearts: 3,
  progress: 0,
  distanceMeters: 0,
  elapsedSec: 0,
  tokensCollected: 0,
  totalTokens: 0,
  actionCallout: '',
  nearSettlement: 'Waterhead',
  playerX: 0,
  playerZ: 0,
  playerHeading: 0,
  fps: 60,
  isGrinding: false,
  isSliding: false,
  isAirborne: false,
};

export default function App() {
  const mapResume = useRef(false);
  const travelRequest=useRef(0);
  const [waypoint,setWaypoint]=useState<MapTarget|null>(null);
  const [travelBusy,setTravelBusy]=useState(false);
  const [travelError,setTravelError]=useState('');
  const lookPointer = useRef<{ id: number; x: number; y: number; startX:number;startY:number;moved:boolean } | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LakelandEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('title');
  const [isReady, setIsReady] = useState(false);
  const [routeLoading,setRouteLoading]=useState(false);
  const routeLoadingRef=useRef(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteDefinition>(LAKELAND_ROUTES.find(route=>route.mode==='freeroam')??LAKELAND_ROUTES[0]);
  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [saveData, setSaveData] = useState<SaveData>(() =>
    loadSaveData({ getItem: key => window.localStorage.getItem(key) }),
  );
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);

  const [showMapModal, setShowMapModal] = useState(false);
  const [showGuide,setShowGuide]=useState(false);
  const [business,setBusiness]=useState<BusinessProfile|null>(null);
  const [showPicnicShelf,setShowPicnicShelf]=useState<string|null>(null);
  const [guideKey,setGuideKey]=useState(0);
  const [guideClosing,setGuideClosing]=useState(false);
  const [guideInitial,setGuideInitial]=useState(()=>readGuideShare(window.location.href));
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [isPhotoMode, setIsPhotoMode] = useState(false);
  const [photoPreset, setPhotoPreset] = useState<PhotoPreset>('runner');

  // Keep body data-state synchronized for accessibility and test verification
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const selectedRouteRef = useRef(selectedRoute);
  selectedRouteRef.current = selectedRoute;
  const saveDataRef = useRef(saveData);
  saveDataRef.current = saveData;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const handleRunEnd = useCallback((result: RunResult) => {
    const nextSave = commitRunToSaveData(saveDataRef.current, result);
    setSaveData(nextSave);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSave));
    } catch {
      // ignore quota error
    }
    setLastResult(result);
    document.body.dataset.state = 'gameover';
    setGameState('gameover');
  }, []);

  // Initialize Three.js LakelandEngine once in an isolated canvas container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new LakelandEngine(container, selectedRouteRef.current, settings, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRunEnd: handleRunEnd,
      onReady: () => {
        setIsReady(true);
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          routeLoadingRef.current=true;setRouteLoading(true);
          void engine.startRun(selectedRouteRef.current,saveDataRef.current.records[selectedRouteRef.current.id]).then(()=>{document.body.dataset.state='playing';setGameState('playing');}).catch(e=>setEngineError(String(e))).finally(()=>{routeLoadingRef.current=false;setRouteLoading(false);});
        }
      },
      onError: (msg) => setEngineError(msg),
      onGraphicsRecovered:()=>setEngineError(null),
    });

    engineRef.current = engine;
    void engine.init();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
    engineRef.current?.setSettings(next);
  }, []);

  const handleSelectRoute = useCallback(
    (route: RouteDefinition) => {
      setSelectedRoute(route);
      // Defer all engine work until the Start button is pressed.
    },
    [],
  );

  const startRouteRun = useCallback(
    async (route: RouteDefinition) => {
      if (!isReady || !engineRef.current||routeLoadingRef.current) return;
      routeLoadingRef.current=true;setRouteLoading(true);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setShowMapModal(false);setShowGuide(false);setBusiness(null);setShowPicnicShelf(null);
      setShowSettingsModal(false);
      setShowTutorialModal(false);
      setIsPhotoMode(false);
      setLastResult(null);
      setSelectedRoute(route);
      try{await engineRef.current.startRun(route,saveDataRef.current.records[route.id]);
        document.body.dataset.state='playing';setGameState('playing');
        if(route.mode==='freeroam'&&guideInitial&&engineRef.current.openGuide())setShowGuide(true);
      }catch(e){setEngineError(e instanceof Error?e.message:String(e));}
      finally{routeLoadingRef.current=false;setRouteLoading(false);}
    },
    [isReady,guideInitial],
  );

  const handleStartCurrentRun = useCallback(() => {
    startRouteRun(selectedRouteRef.current);
  }, [startRouteRun]);

  const handlePause = useCallback((photo = false) => {
    if (gameStateRef.current !== 'playing') return;
    document.body.dataset.state = 'paused';
    setGameState('paused');
    setIsPhotoMode(photo);
    engineRef.current?.setGameState('paused');
    if (photo) {
      engineRef.current?.setPhotoModePreset('runner');
      setPhotoPreset('runner');
    }
  }, []);

  const handleResume = useCallback(() => {
    if (gameStateRef.current !== 'paused') return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setIsPhotoMode(false);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    engineRef.current?.setGameState('playing');
  }, []);

  const travelToStop=useCallback(async(target:MapTarget)=>{
    const engine=engineRef.current,manifest=engine?.getRegionManifest(),lake=engine?.getLakeData(),explorer=LAKELAND_ROUTES.find(r=>r.mode==='freeroam');
    if(!engine||!manifest||!lake||!explorer||!isReady)return;
    const request=++travelRequest.current;setTravelBusy(true);setTravelError('');
    try{
      const keys=travelKeys(target,manifest);
      if(!keys.length)throw Error('No mapped terrain near this destination.');
      const chunks:WorldChunkData[]=[];
      for(let i=0;i<keys.length;i+=5){
        const batch=await Promise.all(keys.slice(i,i+5).map(async key=>{const res=await fetch(import.meta.env.BASE_URL+'regions/'+manifest.id+'/chunks/'+key+'.json');if(!res.ok)throw Error('Destination data unavailable. Please try again.');return await res.json() as WorldChunkData;}));
        if(request!==travelRequest.current)return;chunks.push(...batch);
      }
      const arrival=findArrival(target,chunks,lake);
      if(!arrival)throw Error('No clear mapped arrival found nearby. Choose another point or use a waypoint.');
      if(request!==travelRequest.current)return;
      mapResume.current=false;setWaypoint(target);
      startRouteRun({...explorer,startName:target.name,waypoints:[arrival.point,arrival.heading]});
    }catch(e){if(request===travelRequest.current)setTravelError(e instanceof Error?e.message:'Fast travel unavailable.');}
    finally{if(request===travelRequest.current)setTravelBusy(false);}
  },[startRouteRun,isReady]);

  const closeGuide=useCallback(async(keep=false)=>{if(guideClosing)return;setGuideClosing(true);try{await engineRef.current?.closeGuide(keep);}finally{setShowGuide(false);setGuideClosing(false);setGuideInitial(null);}},[guideClosing]);
  const openGuide=()=>{if(engineRef.current?.openGuide())setShowGuide(true);};
  const closePicnicShelf=useCallback(()=>{
    engineRef.current?.setBusinessPanel(false);setShowPicnicShelf(null);
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('[data-testid="picnic-shelf-marker"]')?.focus());
  },[]);
  const openPicnicShelf=()=>{if(!hud.picnicShelf)return;engineRef.current?.setBusinessPanel(true);setShowPicnicShelf(hud.picnicShelf.section??'mint');};
  const openIceMenu=()=>{engineRef.current?.setBusinessPanel(true);setShowPicnicShelf('ice');};
  const confirmIce=(order:IceOrder)=>{const engine=engineRef.current;if(!engine)return;engine.setBusinessPanel(false);if(engine.orderIceCream(order))setShowPicnicShelf(null);else engine.setBusinessPanel(true);};
  const closeBusiness=useCallback(()=>{engineRef.current?.setBusinessPanel(false);setBusiness(null);},[]);
  const openBusiness=(id:string)=>{const profile=BUSINESS_PROFILES[id];if(!profile)return;engineRef.current?.setBusinessPanel(true);setBusiness(profile);};
  const businessDirections=()=>{if(!business)return;const engine=engineRef.current;if(!engine)return;const from={id:'player',name:'Current location',x:hud.playerX,z:hud.playerZ};if(!showGuide&&!engine.openGuide())return;setGuideInitial({from,to:business.target,mode:'walk'});setGuideKey(k=>k+1);setShowGuide(true);closeBusiness();};
  const openTravelMap = () => {
    mapResume.current = gameState === 'playing';
    if (mapResume.current) handlePause();
    setShowMapModal(true);
  };

  const closeTravelMap = useCallback(() => {
    travelRequest.current++;setTravelBusy(false);setTravelError('');
    setShowMapModal(false);
    if (mapResume.current) handleResume();
    mapResume.current = false;
  }, [handleResume]);

  const handleReturnToTitle = useCallback(() => {
    setIsPhotoMode(false);
    setLastResult(null);
    document.body.dataset.state = 'title';
    setGameState('title');
    engineRef.current?.setGameState('title');
    engineRef.current?.selectRoute(
      selectedRouteRef.current,
      saveDataRef.current.records[selectedRouteRef.current.id],
    );
  }, []);

  const handleToggleMute = useCallback(() => {
    updateSettings({ ...settings, muted: !settings.muted });
  }, [settings, updateSettings]);

  const handleChangeWeather = useCallback(
    (weather: WeatherPreset) => {
      updateSettings({ ...settings, weather });
    },
    [settings, updateSettings],
  );

  // Global keyboard shortcuts (Title start, Pause, Restart, Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if(showPicnicShelf)return; // the native dialog handles cancellation
      if(business){if(e.code==='Escape'){e.preventDefault();closeBusiness();}return;}
      if(showGuide){if(e.code==='Escape'){e.preventDefault();void closeGuide(false);}return;}
      const anyModal = showMapModal || showSettingsModal || showTutorialModal;
      if (anyModal) {
        if (e.code === 'Escape') {
          if (showMapModal) closeTravelMap();
          setShowSettingsModal(false);
          setShowTutorialModal(false);
        }
        return;
      }

      if (gameStateRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartCurrentRun();
        return;
      }

      if (gameStateRef.current === 'playing') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          handlePause(false);
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          handleStartCurrentRun();
        } else if (e.code === 'KeyM') {
          e.preventDefault();
          handleToggleMute();
        }
      } else if (gameStateRef.current === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          handleResume();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    closeTravelMap,closeGuide,showGuide,business,closeBusiness,showPicnicShelf,
    handlePause,
    handleResume,
    handleStartCurrentRun,
    handleToggleMute,
    showMapModal,
    showSettingsModal,
    showTutorialModal,
  ]);

  useEffect(()=>{
    const clearLook=()=>{const pointer=lookPointer.current;lookPointer.current=null;engineRef.current?.setAnimalLookHeld(false);const mount=mountRef.current;if(pointer&&mount?.hasPointerCapture(pointer.id))mount.releasePointerCapture(pointer.id);};
    if(gameState!=='playing'||business||showPicnicShelf||showGuide||showMapModal||showSettingsModal||showTutorialModal)clearLook();
    window.addEventListener('blur',clearLook);document.addEventListener('visibilitychange',clearLook);
    return()=>{window.removeEventListener('blur',clearLook);document.removeEventListener('visibilitychange',clearLook);};
  },[gameState,business,showPicnicShelf,showGuide,showMapModal,showSettingsModal,showTutorialModal]);
  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated WebGL Viewport */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 h-full w-full touch-none"
        onPointerDown={event => {
          if (gameState !== 'playing' || business || showGuide || showMapModal || showSettingsModal || showTutorialModal || selectedRoute.mode !== 'freeroam' || lookPointer.current || (event.pointerType==='mouse'&&event.button!==0)) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          engineRef.current?.setAnimalLookHeld(true);
          lookPointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY,startX:event.clientX,startY:event.clientY,moved:false };
        }}
        onPointerMove={event => {
          const pointer = lookPointer.current;
          if (gameState !== 'playing' || business || showGuide || showMapModal || showSettingsModal || showTutorialModal || pointer?.id !== event.pointerId) return;
          if(Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)>9)pointer.moved=true;
          engineRef.current?.rotateExploreView(event.clientX - pointer.x, event.clientY - pointer.y);
          pointer.x = event.clientX;
          pointer.y = event.clientY;
        }}
        onPointerUp={event=>{const p=lookPointer.current;if(p?.id===event.pointerId){lookPointer.current=null;engineRef.current?.setAnimalLookHeld(false);if(!p.moved&&Math.hypot(event.clientX-p.startX,event.clientY-p.startY)<=9){const id=engineRef.current?.pickBusiness(event.clientX,event.clientY);if(id)openBusiness(id);else engineRef.current?.selectAnimalAt(event.clientX,event.clientY);}}}}
        onPointerCancel={event=>{if(lookPointer.current?.id===event.pointerId){lookPointer.current=null;engineRef.current?.setAnimalLookHeld(false);}}}
        onLostPointerCapture={event=>{if(lookPointer.current?.id===event.pointerId){lookPointer.current=null;engineRef.current?.setAnimalLookHeld(false);}}}
      />

      {/* Initial Terrain Loading Curtain */}
      {(!isReady||routeLoading) && !engineError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-6">
          <div className="font-display text-3xl font-extrabold tracking-tight text-white">
            LAKELAND WORLD
          </div>
          <p className="mt-2 text-sm text-slate-400">
            {routeLoading?'Preparing your route…':'Loading Windermere topography & OpenStreetMap world chunks…'}
          </p>
        </div>
      )}

      {/* WebGL Error Fallback */}
      {engineError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-100">{engineError.startsWith('Restoring')?'Restoring graphics':'Graphics compatibility'}</h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">{engineError}</p>
          <button type="button" onClick={()=>{const url=new URL(window.location.href);url.searchParams.set('safe','1');url.searchParams.delete('autostart');window.location.replace(url.toString());}} className="mt-5 rounded-xl bg-amber-400 px-5 py-3 font-bold text-slate-950">Restart in compatibility mode</button>
        </div>
      )}

      {/* Title Screen */}
      {gameState === 'title' && (
        <TitleScreen
          routes={LAKELAND_ROUTES}
          selectedRouteId={selectedRoute.id}
          onSelectRoute={handleSelectRoute}
          onStartRun={handleStartCurrentRun}
          onOpenMap={() => setShowMapModal(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenTutorial={() => setShowTutorialModal(true)}
          weather={settings.weather}
          onChangeWeather={handleChangeWeather}
          saveData={saveData}
          isReady={isReady&&!routeLoading}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState === 'playing' && !showGuide && !business && !showPicnicShelf && (
        <GameHUD
          hud={hud}
          waypoint={waypoint} onClearWaypoint={()=>{setWaypoint(null);engineRef.current?.clearGuideLine();}}
          route={selectedRoute}
          lakeData={engineRef.current?.getLakeData() ?? null}
          muted={settings.muted}
          touchMode={settings.touchMode}
          onToggleMute={handleToggleMute}
          onPause={() => handlePause(false)}
          onOpenPhotoMode={() => handlePause(true)}
          onRestart={handleStartCurrentRun}
          onTouchSteer={(val) => engineRef.current?.setTouchSteer(val)}
          onTouchJump={() => engineRef.current?.triggerTouchJump()}
          onToggleFlight={()=>engineRef.current?.toggleFreeFlight()}
          onWaterInteract={()=>engineRef.current?.interactWater()}
          onCruiseAction={action=>engineRef.current?.cruiseAction(action)}
          onLeisureAction={action=>action==='buy'?openIceMenu():engineRef.current?.leisureAction(action)}
          onTalkAttendant={()=>engineRef.current?.talkAttendant()}
          onParasail={()=>engineRef.current?.startParasailing()}
          onParasailReturn={()=>engineRef.current?.returnParasailing()}
          onSwitchCharacter={()=>engineRef.current?.switchCharacter()}
          onSelectAnimal={(x,y)=>engineRef.current?.selectAnimalAt(x,y)}
          onExitAnimal={()=>engineRef.current?.exitAnimal()}
          onFeedAnimal={()=>engineRef.current?.feedAnimal()}
          onBusInteract={()=>engineRef.current?.interactBus()}
          onBusDrive={()=>engineRef.current?.takeBusWheel()}
          onAccelerator={pressed=>engineRef.current?.setAccelerator(pressed)}
          onSetSwimFast={fast=>engineRef.current?.setSwimFast(fast)}
          onFlightVertical={value=>engineRef.current?.setFlightVertical(value)}
          onTouchSlide={() => engineRef.current?.triggerTouchSlide()}
          onOpenMap={openTravelMap}
          onOpenGuide={openGuide}
          onOpenBusiness={openBusiness}
          onFlightBoost={n=>engineRef.current?.setFlightBoost(n)}
          onTouchAdvance={value => engineRef.current?.setTouchAdvance(value)}
          onExploreHere={() => {
            const route=LAKELAND_ROUTES.find(r=>r.mode==='freeroam');
            if(!route)return;
            const x=hud.playerX,z=hud.playerZ,h=hud.playerHeading;
            startRouteRun({...route,startName:hud.nearSettlement,waypoints:[[x,z],[x-Math.sin(h)*8,z-Math.cos(h)*8]]});
          }}
          onToggleExplorePace={() => engineRef.current?.toggleExplorePace()}
          onSetExplorePace={pace=>engineRef.current?.setExplorePace(pace)}
          onRecenterExploreCamera={()=>engineRef.current?.recenterExploreCamera()}
          onToggleExploreView={() => engineRef.current?.toggleExploreView()}
          onToggleExploreLabels={() => engineRef.current?.toggleExploreLabels()}
          onShopDoor={() => engineRef.current?.toggleShop()}
          onPicnicShelf={openPicnicShelf}
        />
      )}

      {showGuide&&engineRef.current&&<GuideOverlay key={guideKey} onBusiness={openBusiness} engine={engineRef.current} player={{id:'player',name:'Current location',x:hud.playerX,z:hud.playerZ}} initial={guideInitial} onClose={keep=>void closeGuide(keep)} onFollow={target=>{setWaypoint(target);void closeGuide(true);}}/>}
      {showPicnicShelf==='ice'?<IceCreamMenu onClose={closePicnicShelf} onConfirm={confirmIce}/>:showPicnicShelf&&<PicnicShelf sectionId={showPicnicShelf} onClose={closePicnicShelf}/>}
      {business&&<BusinessPanel profile={business} onClose={closeBusiness} onDirections={businessDirections} canBuy={!showGuide&&!!hud.canBuyIce} onVirtualBuy={()=>{closeBusiness();openIceMenu();}}/>}
      {guideClosing&&<div className="fixed inset-0 z-40 bg-slate-950/70 flex items-center justify-center text-white">Returning to your location…</div>}
      {/* Pause & Photo Mode Modal */}
      {gameState === 'paused' && !showSettingsModal && !showMapModal && (
        <PauseAndPhotoModal
          isPhotoMode={isPhotoMode}
          exploring={selectedRoute.mode==='freeroam'}
          labelsVisible={!hud.cleanExploreMode}
          muted={settings.muted}
          onToggleLabels={()=>engineRef.current?.toggleExploreLabels()}
          onToggleMute={handleToggleMute}
          photoPreset={photoPreset}
          onTogglePhotoMode={(enabled) => {
            setIsPhotoMode(enabled);
            if (enabled) {
              setPhotoPreset('runner');
              engineRef.current?.setPhotoModePreset('runner');
            }
          }}
          onSelectPhotoPreset={(preset) => {
            setPhotoPreset(preset);
            engineRef.current?.setPhotoModePreset(preset);
          }}
          onOrbitPhoto={(dx, dy, dz) => engineRef.current?.orbitPhotoCamera(dx, dy, dz)}
          onResume={handleResume}
          onRestart={handleStartCurrentRun}
          onOpenSettings={() => setShowSettingsModal(true)}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {/* End of Run Results Modal */}
      {gameState === 'gameover' && lastResult && (
        <ResultsModal
          result={lastResult}
          onPlayAgain={handleStartCurrentRun}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {/* Interactive Geographic Map Modal */}
      {showMapModal && (
        <InteractiveMapModal
          manifest={engineRef.current?.getRegionManifest() ?? null}
          lakeData={engineRef.current?.getLakeData() ?? null}
          routes={LAKELAND_ROUTES}
          selectedRouteId={selectedRoute.id}
          onSelectRoute={gameState === 'title' ? handleSelectRoute : () => {}}
          onSelectAndStart={route => { mapResume.current = false; startRouteRun(route); }}
          player={gameState === 'title' ? undefined : { x: hud.playerX, z: hud.playerZ }}
          onTravel={travelToStop}
          waypoint={waypoint} onWaypoint={setWaypoint} busy={travelBusy} travelError={travelError}
          onClose={closeTravelMap}
        />
      )}

      {/* Settings & Attribution Modal */}
      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* How-To-Play Modal */}
      {showTutorialModal && <TutorialModal onClose={() => setShowTutorialModal(false)} />}
    </div>
  );
}
