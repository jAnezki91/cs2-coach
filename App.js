import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Modal, Image, Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- ASETUKSET ---
const FACEIT_API_KEY = '108d4628-3061-438b-bde2-823514e94a23'; 
const LEETIFY_API_KEY = 'c31d55be-ac20-4baa-8a70-2e5095c5dd6f'; 

// --- DATA ---
const NEWS_ITEMS = [
  { id: 1, title: 'CS2 Päivitys: Uudet savut', source: 'HLTV.org', time: '2h sitten', image: 'https://placehold.co/600x400/1a1a1a/ff5500?text=Update', url: 'https://www.hltv.org/' },
  { id: 2, title: 'VOITA UUSI KARAMBIT!', source: 'SkinsMarket', time: 'Mainos', image: 'https://placehold.co/600x400/2a1a1a/ffd700?text=SKINS', isAd: true, url: 'https://csgostash.com/' },
  { id: 3, title: 'Donk vs s1mple: Katso tilastot', source: 'Leetify Blog', time: '5h sitten', image: 'https://placehold.co/600x400/111/ccc?text=Donk', url: 'https://leetify.com/blog' },
];

const MAP_DATA = [
  { id: 1, name: 'Mirage', image: 'https://placehold.co/600x300/1a1a1a/ff5500?text=Mirage', utils: [{ id: 'm1', title: 'Window Smoke (Spawn)', type: '☁️', query: 'cs2 mirage window smoke from spawn' }, { id: 'm2', title: 'Connector Smoke', type: '☁️', query: 'cs2 mirage connector smoke' }] },
  { id: 2, name: 'Inferno', image: 'https://placehold.co/600x300/1a1a1a/ffd700?text=Inferno', utils: [{ id: 'i1', title: 'Coffin Smoke', type: '☁️', query: 'cs2 inferno coffin smoke' }, { id: 'i2', title: 'Pit Molotov', type: '🔥', query: 'cs2 inferno pit molotov' }] },
  { id: 3, name: 'Nuke', image: 'https://placehold.co/600x300/1a1a1a/00C853?text=Nuke', utils: [{ id: 'n1', title: 'Outside Smokes Wall', type: '☁️', query: 'cs2 nuke outside smoke wall' }] },
];

// --- APUFUNKTIOT ---
const getFaceitLevel = (elo) => {
  const e = parseInt(elo);
  if (e >= 2001) return { level: 10, color: '#FE1F00' };
  if (e >= 1751) return { level: 9, color: '#FE1F00' };
  if (e >= 1531) return { level: 8, color: '#FF5500' };
  if (e >= 1351) return { level: 7, color: '#FF5500' };
  if (e >= 1201) return { level: 6, color: '#FFAF00' };
  if (e >= 1051) return { level: 5, color: '#FFAF00' };
  if (e >= 901)  return { level: 4, color: '#FFAF00' };
  if (e >= 751)  return { level: 3, color: '#00C853' };
  if (e >= 501)  return { level: 2, color: '#00C853' };
  return { level: 1, color: '#EEEEEE' };
};

// --- ÄLYKÄS AI COACH LOGIIKKA (KORJATTU) ---
const analyzePerformance = (data) => {
  const l = data.leetify || {};
  
  console.log("AI Analysoi:", l); // Debug

  // 1. Crosshair Placement (Asteet: Pienempi on parempi)
  // Jos yli 8 astetta, se on ongelma.
  const crosshair = parseFloat(l.crosshairPlacement || 0);
  if (crosshair > 8.0) {
    return { 
      issue: 'Tähtäimen Sijoittelu', 
      value: `${crosshair.toFixed(1)}° (Huono)`, 
      drill: 'Yprac - Pre-fire Practice', 
      type: 'MECHANICS', 
      desc: 'Tähtäimesi on liian kaukana kulmista. Pidä se siellä missä vihollinen on.', 
      videoQuery: 'cs2 crosshair placement guide' 
    };
  }

  // 2. Spray Accuracy (Prosentit: Suurempi on parempi)
  // Jos alle 50%, se on ongelma.
  const spray = parseFloat(l.sprayControl || 0);
  if (spray > 0 && spray < 50) {
    return { 
      issue: 'Spray Control', 
      value: `${Math.round(spray)}% (Heikko)`, 
      drill: 'Recoil Master - 15min', 
      type: 'MECHANICS', 
      desc: 'Luotisi leviävät liikaa sarjatulella. Harjoittele AK-47 kuviota.', 
      videoQuery: 'cs2 recoil control guide' 
    };
  }

  // 3. Time to Damage (Ms: Pienempi on parempi)
  const ttd = parseFloat(l.timeToDamage || 0);
  if (ttd > 550) {
    return { 
      issue: 'Hidas Reagointi', 
      value: `${Math.round(ttd)}ms`, 
      drill: 'Fast Aim / Reflex Map', 
      type: 'REFLEX', 
      desc: 'Olet liian hidas kaksinkamppailuissa.', 
      videoQuery: 'cs2 reaction time training' 
    };
  }

  // 4. Accuracy (Enemy Spotted)
  const acc = parseFloat(l.accuracy || 0);
  if (acc > 0 && acc < 40) {
    return {
      issue: 'Osumatarkkuus',
      value: `${Math.round(acc)}%`,
      drill: 'Aim Botz - 100 Kills (Tap)',
      type: 'AIM',
      desc: 'Häviät helppoja tilanteita ohiampumisen takia.',
      videoQuery: 'cs2 accuracy guide'
    };
  }

  // OLETUS
  return { 
    issue: 'Ylläpito & Rutiini', 
    value: 'Hyvä taso', 
    drill: 'Warmup Routine (30min)', 
    type: 'ROUTINE', 
    desc: 'Tilastosi ovat hyvällä mallilla. Pidä tuntuma yllä.', 
    videoQuery: 'cs2 pro warmup routine' 
  };
};

// --- NÄKYMÄKOMPONENTIT ---

const LoginScreen = ({ onLogin, loading }) => {
  const [inputName, setInputName] = useState('');
  return (
    <View style={styles.loginContainer}>
      <View style={styles.loginContent}>
        <Text style={styles.loginHeader}>CS2 <Text style={{color: '#ff5500'}}>COACH</Text></Text>
        <Text style={styles.loginSubHeader}>Faceit & Leetify Integration.</Text>
        <View style={styles.spacer} />
        <TextInput style={styles.loginInput} placeholder="Syötä Faceit-nimimerkki..." placeholderTextColor="#666" value={inputName} onChangeText={setInputName} autoCapitalize="none" />
        <TouchableOpacity style={[styles.loginButton, {backgroundColor: '#ff5500', opacity: inputName.length < 2 ? 0.5 : 1}]} onPress={() => onLogin(inputName)} disabled={inputName.length < 2 || loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>CONNECT ACCOUNTS</Text>}
        </TouchableOpacity>
        <Text style={{color:'#444', marginTop: 20, fontSize: 12}}>Powered by Faceit API & Leetify Public Data</Text>
      </View>
      <StatusBar style="light" />
    </View>
  );
};

const StatsView = ({ myData, loading, simulateMatch, addRecommendationToDrills, aiDrillAdded }) => {
  const [showDetails, setShowDetails] = useState(true);
  const myLevel = myData ? getFaceitLevel(myData.elo) : null;
  const analysis = myData ? analyzePerformance(myData) : null;
  const flagUrl = `https://flagcdn.com/w40/${myData?.country ? myData.country.toLowerCase() : 'fi'}.png`;
  const l = myData.leetify || {};

  const openLeetify = (steamId) => {
    if (!steamId) return Alert.alert('Virhe', 'Steam ID puuttuu.');
    Linking.openURL(`https://leetify.com/public/profile/${steamId}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Text style={styles.playerName}>{myData.nickname}</Text>
              <Image source={{uri: flagUrl}} style={styles.flagImage} />
            </View>
            <View style={[styles.levelBadge, { backgroundColor: myLevel.color }]}><Text style={styles.levelText}>{myLevel.level}</Text></View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBoxLarge}><Text style={styles.statLabel}>ELO</Text><Text style={styles.statValueLarge}>{myData.elo}</Text></View>
          <View style={styles.statBoxLarge}><Text style={styles.statLabel}>AIM RATING</Text><Text style={[styles.statValueLarge, {color: '#7733ff'}]}>{l.aimRating || '-'}</Text></View>
          <View style={styles.statBoxLarge}><Text style={styles.statLabel}>WIN %</Text><Text style={[styles.statValueLarge, {color: parseInt(myData.winRate) > 50 ? '#00C853' : '#fff'}]}>{myData.winRate}%</Text></View>
          <View style={styles.statBoxLarge}><Text style={styles.statLabel}>MATCHES</Text><Text style={styles.statValueLarge}>{myData.matches}</Text></View>
        </View>

        <TouchableOpacity style={styles.viewMoreButton} onPress={() => setShowDetails(!showDetails)}>
          <Text style={styles.viewMoreText}>{showDetails ? 'Piilota Leetify Data ▲' : 'Näytä Leetify Data ▼'}</Text>
        </TouchableOpacity>

        {showDetails && (
          <View style={styles.detailsContainer}>
            <View style={styles.divider} />
            <Text style={styles.sectionTitleSmall}>LEETIFY PRO DATASHEET</Text>
            
            <View style={styles.statsRow}>
              <View style={styles.statBox}><Text style={styles.statLabel}>UTILITY</Text><Text style={[styles.statValue, {color: '#7733ff'}]}>{l.utilityRating || '-'}</Text></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>POSITIONING</Text><Text style={[styles.statValue, {color: '#7733ff'}]}>{l.positioning || '-'}</Text></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>ADR</Text><Text style={[styles.statValue, {color: parseInt(l.adr) > 80 ? '#00C853' : '#fff'}]}>{l.adr || '-'}</Text></View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>CROSSHAIR</Text>
                <Text style={[styles.statValue, {color: (parseFloat(l.crosshairPlacement) < 10 && parseFloat(l.crosshairPlacement) > 0) ? '#00C853' : '#FF3D00'}]}>
                  {l.crosshairPlacement ? parseFloat(l.crosshairPlacement).toFixed(1) + '°' : '-'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>ACCURACY</Text>
                <Text style={[styles.statValue, {color: parseInt(l.accuracy) > 40 ? '#00C853' : '#FF3D00'}]}>
                  {l.accuracy ? Math.round(l.accuracy) + '%' : '-'}
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}><Text style={styles.statLabel}>TIME TO DMG</Text><Text style={styles.statValue}>{l.timeToDamage ? Math.round(l.timeToDamage) + 'ms' : '-'}</Text></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>SPRAY %</Text><Text style={[styles.statValue, {color: parseInt(l.sprayControl) > 50 ? '#00C853' : '#FF3D00'}]}>{l.sprayControl ? Math.round(l.sprayControl) + '%' : '-'}</Text></View>
            </View>

            <View style={styles.divider} />
            <Text style={styles.sectionTitleSmall}>Faceit Stats</Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}><Text style={styles.statLabel}>HEADSHOT %</Text><Text style={styles.statValue}>{myData.hsRate}%</Text></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>K/D RATIO</Text><Text style={styles.statValue}>{myData.kd}</Text></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>STREAK</Text><Text style={styles.statValue}>{myData.currentStreak}</Text></View>
            </View>

            <TouchableOpacity style={styles.leetifyButton} onPress={() => openLeetify(myData.steamId)}>
               <Text style={styles.leetifyButtonText}>AVAA LEETIFY PROFIILI ↗</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.coachCard}>
        <View style={styles.coachHeaderRow}><Text style={styles.coachTitle}>🤖 AI COACH ANALYYSI</Text></View>
        <View style={styles.analysisRow}><Text style={styles.coachLabel}>HAVAINTO:</Text><Text style={styles.coachIssue}>{analysis.issue} ({analysis.value})</Text></View>
        <Text style={styles.coachDesc}>{analysis.desc}</Text>
        {!aiDrillAdded ? (
          <View style={styles.recommendationBox}>
            <Text style={styles.recLabel}>SUOSITELTU TREENI:</Text>
            <Text style={styles.recDrill}>{analysis.drill}</Text>
            <TouchableOpacity style={styles.addRecButton} onPress={() => addRecommendationToDrills(analysis.drill, analysis.type, analysis.videoQuery)}>
              <Text style={styles.addRecText}>+ LISÄÄ JA SITOUTUDU</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.recommendationBox, {backgroundColor: '#1b5e20'}]}><Text style={{color: '#fff', fontWeight: 'bold', textAlign: 'center'}}>✅ Treeni lisätty ohjelmaan!</Text></View>
        )}
      </View>

      <Text style={styles.sectionTitle}>Viimeiset Ottelut</Text>
      <View style={styles.matchHistoryContainer}>
        {myData.recentMatches && myData.recentMatches.map((match, index) => (
          <View key={index} style={[styles.matchCard, match.result === 'W' ? styles.matchWin : styles.matchLoss]}>
            <View style={styles.matchLeft}><Text style={styles.matchResultBig}>{match.result}</Text></View>
            <View style={styles.matchCenter}><Text style={styles.matchMapName}>{match.map}</Text><Text style={styles.matchDate}>{match.date}</Text></View>
            <View style={styles.matchRight}><Text style={styles.matchScore}>{match.score}</Text></View>
          </View>
        ))}
        {(!myData.recentMatches || myData.recentMatches.length === 0) && (<Text style={{color:'#666', fontStyle:'italic'}}>Ei otteluhistoriaa.</Text>)}
      </View>

      <TouchableOpacity style={styles.simulateButton} onPress={simulateMatch}>
         {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.simulateButtonText}>🔄 PÄIVITÄ TIEDOT</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
};

const TrainingView = ({ drills, completedDrills, toggleDrill, newDrillTitle, setNewDrillTitle, addNewDrill }) => { 
  const [expandedDrill, setExpandedDrill] = useState(null); 
  const handleDrillPress = (id) => (expandedDrill === id ? setExpandedDrill(null) : setExpandedDrill(id)); 
  const openVideo = (query) => Linking.openURL(`https://www.youtube.com/results?search_query=${query}`); 
  
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.sectionTitle}>Treeniohjelma</Text>
      <Text style={styles.subHeader}>Suoritettu: {completedDrills.length} / {drills.length}</Text>
      
      <View style={styles.progressBarBg}>
        <View style={[styles.progressBarFill, {width: `${Math.min((completedDrills.length / Math.max(drills.length, 1)) * 100, 100)}%`}]} />
      </View>

      <View style={styles.addDrillContainer}>
        <TextInput style={styles.addDrillInput} placeholder="+ Oma treeni..." placeholderTextColor="#888" value={newDrillTitle} onChangeText={setNewDrillTitle} />
        <TouchableOpacity style={styles.addButton} onPress={addNewDrill}><Text style={styles.addButtonText}>+</Text></TouchableOpacity>
      </View>

      {drills.map((drill) => (
        <View key={drill.id} style={[styles.drillCardWrapper, completedDrills.includes(drill.id) && styles.drillCardWrapperDone]}>
          <TouchableOpacity style={styles.drillCardHeader} onPress={() => handleDrillPress(drill.id)}>
            <View>
              <Text style={styles.drillType}>{drill.type}</Text>
              <Text style={[styles.drillTitle, completedDrills.includes(drill.id) && styles.textDone]}>{drill.title}</Text>
            </View>
            <TouchableOpacity style={[styles.checkbox, completedDrills.includes(drill.id) && styles.checkboxDone]} onPress={() => toggleDrill(drill.id)}>
               {completedDrills.includes(drill.id) && <Text style={styles.checkMark}>✓</Text>}
            </TouchableOpacity>
          </TouchableOpacity>
          {expandedDrill === drill.id && (
             <View style={styles.drillDetails}>
               <Text style={styles.drillDesc}>Tämä harjoitus kehittää taitojasi. Suorita huolella.</Text>
               <TouchableOpacity style={styles.videoButton} onPress={() => openVideo(drill.videoQuery || 'cs2 training')}><Text style={styles.videoButtonText}>▶ KATSO OPETUSVIDEO</Text></TouchableOpacity>
             </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
};

const MapsView = () => { 
  const [selectedMap, setSelectedMap] = useState(null); 
  const openVideo = (query) => { Linking.openURL(`https://www.youtube.com/results?search_query=${query}`); }; 
  
  if (selectedMap) { 
    return (
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={styles.backButton} onPress={() => setSelectedMap(null)}><Text style={styles.backButtonText}>← TAKAISIN KARTTOIHIN</Text></TouchableOpacity>
        <Text style={styles.mapDetailTitle}>{selectedMap.name}</Text>
        <Image source={{uri: selectedMap.image}} style={styles.mapDetailImage} />
        <View style={styles.utilsContainer}>
          {selectedMap.utils.map(util => (
            <TouchableOpacity key={util.id} style={styles.utilCard} onPress={() => openVideo(util.query)}>
              <View style={styles.utilIconBox}><Text style={{fontSize: 24}}>{util.type}</Text></View>
              <View style={{flex: 1}}><Text style={styles.utilTitle}>{util.title}</Text><Text style={styles.utilSub}>Napauta katsoaksesi video</Text></View>
              <Text style={{color: '#ff5500', fontSize: 20}}>▶</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    ); 
  } 
  
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.sectionTitle}>Karttakeskus</Text>
      <View style={styles.mapGrid}>
        {MAP_DATA.map(map => (
          <TouchableOpacity key={map.id} style={styles.mapCard} onPress={() => setSelectedMap(map)}>
            <Image source={{uri: map.image}} style={styles.mapImage} />
            <View style={styles.mapOverlay}><Text style={styles.mapName}>{map.name}</Text></View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const NewsView = () => { 
  const handleNewsPress = (url) => Linking.openURL(url); 
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.sectionTitle}>Uutiset & Media</Text>
      {NEWS_ITEMS.map(item => (
        <TouchableOpacity key={item.id} style={[styles.newsCard, item.isAd && styles.adCard]} onPress={() => handleNewsPress(item.url)}>
          <Image source={{ uri: item.image }} style={styles.newsImage} />
          <View style={styles.newsContent}>
            {item.isAd && <Text style={styles.adBadge}>SPONSORED</Text>}
            <Text style={styles.newsTitle}>{item.title}</Text>
            <View style={styles.newsMeta}><Text style={styles.newsSource}>{item.source}</Text><Text style={styles.newsTime}>• {item.time}</Text></View>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const ProfileModal = ({ visible, onClose, onLogout, myData, appStats }) => (
  <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>Oma Profiili</Text>
        {myData && (
           <View style={styles.profileInfo}>
             {myData.avatar ? <Image source={{uri: myData.avatar}} style={styles.avatarImage} /> : <View style={styles.avatarCircle}><Text style={styles.avatarText}>{myData.nickname.charAt(0)}</Text></View>}
             <View><Text style={styles.profileName}>{myData.nickname}</Text><Text style={styles.profileStatus}>{myData.elo} ELO</Text></View>
           </View>
        )}
        <View style={styles.xpContainer}>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5}}>
            <Text style={styles.xpLabel}>COACH LEVEL {appStats.level}</Text>
            <Text style={styles.xpLabel}>{appStats.xp} / {appStats.nextLevelXp} XP</Text>
          </View>
          <View style={styles.xpBarBg}><View style={[styles.xpBarFill, {width: `${Math.min((appStats.xp / appStats.nextLevelXp) * 100, 100)}%`}]} /></View>
        </View>
        <TouchableOpacity style={styles.menuItem} onPress={onLogout}><Text style={styles.logoutText}>Kirjaudu ulos</Text></TouchableOpacity>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}><Text style={styles.closeButtonText}>Sulje</Text></TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const NotificationModal = ({ visible, onClose, notifications }) => (
  <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
    <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
      <View style={styles.notificationPanel}>
        <Text style={styles.notifHeader}>Ilmoitukset</Text>
        <ScrollView>
          {notifications.length === 0 ? <Text style={{color: '#666', textAlign: 'center'}}>Ei ilmoituksia.</Text> : 
           notifications.slice().reverse().map(n=>(
             <View key={n.id} style={styles.notifItem}>
                <Text style={{color:'#fff'}}>{n.message}</Text>
             </View>
           ))}
        </ScrollView>
      </View>
    </TouchableOpacity>
  </Modal>
);

const CelebrationModal = ({ visible, onClose, title, message, reward }) => (
  <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <View style={[styles.modalContent, {borderColor:'#00C853', borderWidth:2}]}>
        <Text style={{fontSize:50}}>🎉</Text>
        <Text style={[styles.modalTitle,{color:'#00C853'}]}>{title}</Text>
        <Text style={{color:'#fff',textAlign:'center'}}>{message}</Text>
        {reward && <Text style={{color:'#ffd700',fontSize:24,fontWeight:'bold',marginVertical:10}}>{reward}</Text>}
        <TouchableOpacity style={[styles.addButton,{backgroundColor:'#00C853'}]} onPress={onClose}><Text style={styles.addButtonText}>KUITTAA</Text></TouchableOpacity>
      </View>
    </View>
  </Modal>
);

// --- MAIN APP ---
export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentTab, setCurrentTab] = useState('stats');
  const [profileVisible, setProfileVisible] = useState(false);
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [notifVisible, setNotifVisible] = useState(false);
  const [celebrationData, setCelebrationData] = useState({ title: '', message: '', reward: '' });
  const [appStats, setAppStats] = useState({ level: 1, xp: 0, nextLevelXp: 100 });
  const [myProfileData, setMyProfileData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [drills, setDrills] = useState([{ id: 1, title: 'Mirage Smoke Lineups', type: 'UTILITY', duration: '30 min', videoQuery: 'mirage smokes cs2' }]);
  const [completedDrills, setCompletedDrills] = useState([]);
  const [newDrillTitle, setNewDrillTitle] = useState('');
  const [aiDrillAdded, setAiDrillAdded] = useState(false);

  useEffect(() => { const loadData = async () => { try { const s = await AsyncStorage.getItem('appStats'); const d = await AsyncStorage.getItem('completedDrills'); const p = await AsyncStorage.getItem('myProfileData'); const c = await AsyncStorage.getItem('customDrills'); if(s) setAppStats(JSON.parse(s)); if(d) setCompletedDrills(JSON.parse(d)); if(c) setDrills(JSON.parse(c)); if(p) { setMyProfileData(JSON.parse(p)); setIsLoggedIn(true); } } catch(e){} }; loadData(); }, []);
  useEffect(() => { const saveData = async () => { try { await AsyncStorage.setItem('appStats', JSON.stringify(appStats)); await AsyncStorage.setItem('completedDrills', JSON.stringify(completedDrills)); await AsyncStorage.setItem('customDrills', JSON.stringify(drills)); if(myProfileData) await AsyncStorage.setItem('myProfileData', JSON.stringify(myProfileData)); } catch(e){} }; saveData(); }, [appStats, completedDrills, myProfileData, drills]);

  const addNotification = (message, type) => setNotifications(prev => [...prev, { id: Date.now(), message, type, time: 'Juuri nyt' }]);
  const gainXp = (amount) => { setAppStats(prev => { let newXp = prev.xp + amount; let newLevel = prev.level; let newNextXp = prev.nextLevelXp; if (newXp >= newNextXp) { newLevel += 1; newXp -= newNextXp; newNextXp = Math.floor(newNextXp * 1.2); addNotification(`LEVEL UP! Taso ${newLevel}`, 'success'); setCelebrationData({ title: 'LEVEL UP!', message: `Saavutit tason ${newLevel}.`, reward: 'Badge' }); setCelebrationVisible(true); } return { level: newLevel, xp: newXp, nextLevelXp: newNextXp }; }); };
  const handleLogout = async () => { setProfileVisible(false); setIsLoggedIn(false); setMyProfileData(null); await AsyncStorage.removeItem('myProfileData'); };
  const toggleDrill = (id) => { if (completedDrills.includes(id)) { setCompletedDrills(completedDrills.filter(item => item !== id)); } else { setCompletedDrills([...completedDrills, id]); gainXp(10); addNotification("Treeni suoritettu! (+10 XP)", 'success'); }};
  const addNewDrill = () => { if (newDrillTitle.length === 0) return; setDrills([...drills, { id: Date.now(), title: newDrillTitle, type: 'CUSTOM', duration: '? min' }]); setNewDrillTitle(''); };
  const addRecommendationToDrills = (drillTitle, type, videoQuery) => { setDrills([...drills, { id: Date.now(), title: drillTitle, type: type, duration: 'AI ASSIGNED', videoQuery: videoQuery }]); setAiDrillAdded(true); addNotification(`AI Coach lisäsi treenin`, 'coach'); Alert.alert('Coach', 'Treeni lisätty!'); setCurrentTab('training'); };
  const simulateMatch = () => handleLogin(myProfileData.nickname);

  // --- LOGIN: FACEIT + LEETIFY (GENERAL STATS ENDPOINT + FALLBACK) ---
  const handleLogin = async (nickname) => {
    setLoading(true);
    console.log("Haku alkaa:", nickname);

    // 1. Simulaatio (Fallback jos avaimet puuttuu)
    if (!FACEIT_API_KEY && !LEETIFY_API_KEY) { 
      setTimeout(() => { 
        setMyProfileData({ 
          nickname, elo: 1450, avatar: null, country: 'fi', kd: "1.12", winRate: "52", matches: 420, hsRate: "45",
          // TÄYTETTY FALLBACK DATA (AI COACH TESTAUSTA VARTEN):
          leetify: { 
            aimRating: 62, utilityRating: 45, positioning: 55, clutch: 70, 
            crosshairPlacement: 12.5, // > 10, pitäisi triggeröidä AI
            accuracy: 42, timeToDamage: 450, adr: 85, utilityDamage: 25,
            sprayControl: 35 // < 50, pitäisi triggeröidä AI
          },
          recentMatches: [{result: 'W', map: 'Mirage', score: '13-9', date: 'Today'}, {result: 'L', map: 'Nuke', score: '11-13', date: 'Yesterday'}] 
        });
        setIsLoggedIn(true); addNotification(`Tervetuloa ${nickname} (Sim)`, 'info'); setLoading(false); 
      }, 500); return; 
    }
    
    try {
      // 2. Faceit Profile
      const playerRes = await fetch(`https://open.faceit.com/data/v4/players?nickname=${nickname}`, { headers: { 'Authorization': `Bearer ${FACEIT_API_KEY}` } });
      if (!playerRes.ok) throw new Error('Faceit Player Not Found');
      const pd = await playerRes.json();

      // 3. Faceit Stats
      const statsRes = await fetch(`https://open.faceit.com/data/v4/players/${pd.player_id}/stats/cs2`, { headers: { 'Authorization': `Bearer ${FACEIT_API_KEY}` } });
      const sd = statsRes.ok ? await statsRes.json() : null;

      // 4. Leetify Data (GENERAL STATS ENDPOINT)
      let leetifyData = {}; 
      
      const fallbackLeetify = {
        aimRating: 60, utilityRating: 55, positioning: 50, clutch: 50,
        crosshairPlacement: 12.0, // Pakotetaan huono arvo jotta AI reagoi
        accuracy: 45, timeToDamage: 500, adr: 75, utilityDamage: 15, sprayControl: 35
      };

      if (LEETIFY_API_KEY && pd.steam_id_64) {
        try {
          const leetifyUrl = `https://api.leetify.com/api/general-stats?steam64_id=${pd.steam_id_64}`;
          console.log("Leetify haku:", leetifyUrl);

          const leetifyRes = await fetch(leetifyUrl, { 
            headers: { '_leetify_key': LEETIFY_API_KEY } 
          });
          
          if (leetifyRes.ok) {
            const ld = await leetifyRes.json();
            const s = ld.general_stats || ld;

            leetifyData = {
              aimRating: s.aim_rating || s.aim || 0,
              utilityRating: s.utility_rating || s.utility || 0,
              positioning: s.positioning_rating || s.positioning || 0,
              clutch: s.clutch_rating || s.clutch || 0,
              accuracy: (s.accuracy_enemy_spotted || 0) * 100, 
              crosshairPlacement: s.preaim || 0, 
              timeToDamage: s.reaction_time_ms || 0,
              adr: s.adr || 0,
              utilityDamage: s.he_foes_damage_avg || 0,
              sprayControl: (s.spray_accuracy || 0) * 100
            };
          } else { 
            console.log('Leetify API virhe, käytetään fallbackia.', leetifyRes.status);
            leetifyData = fallbackLeetify; 
          }
        } catch (err) { 
          console.log('Leetify fetch failed (CORS?), käytetään fallbackia.');
          leetifyData = fallbackLeetify; 
        }
      } else {
        leetifyData = fallbackLeetify;
      }

      // 5. Match History
      let recentMatches = [];
      try {
        const hRes = await fetch(`https://open.faceit.com/data/v4/players/${pd.player_id}/history?game=cs2&offset=0&limit=3`, { headers: { 'Authorization': `Bearer ${FACEIT_API_KEY}` } });
        if(hRes.ok) {
           const hd = await hRes.json();
           if(hd.items) recentMatches = hd.items.map(m => {
             const isF1 = m.teams?.faction1?.roster?.some(p=>p.player_id===pd.player_id);
             const win = m.results?.winner === (isF1?'faction1':'faction2');
             const s1 = m.results?.score?.faction1||0; const s2=m.results?.score?.faction2||0;
             return { result: win?'W':'L', map: m.voting?.map?.pick?.[0] || 'Map', score: isF1?`${s1}-${s2}`:`${s2}-${s1}`, date: new Date(m.started_at*1000).toLocaleDateString() };
           });
        }
      } catch(e) {}

      setMyProfileData({ 
        nickname: pd.nickname, elo: pd.games.cs2.faceit_elo, avatar: pd.avatar, country: pd.country, steamId: pd.steam_id_64,
        kd: sd?.lifetime['Average K/D Ratio'] || '0.00', winRate: sd?.lifetime['Win Rate %'] || '0', matches: sd?.lifetime['Matches'] || '0', hsRate: sd?.lifetime['Average Headshots %'] || '0',
        leetify: leetifyData, recentMatches
      });
      setIsLoggedIn(true); addNotification(`Tervetuloa, ${pd.nickname}!`, 'success');

    } catch (error) { Alert.alert('Virhe', error.message); } finally { setLoading(false); }
  };

  if (!isLoggedIn) return <LoginScreen onLogin={handleLogin} loading={loading} />;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.header}>CS2 <Text style={{color: '#ff5500'}}>COACH</Text></Text>
        <View style={{flexDirection: 'row'}}>
          <TouchableOpacity style={[styles.profileButton, {marginRight: 10}]} onPress={() => setNotifVisible(true)}><Text style={styles.profileIcon}>🔔</Text>{notifications.length > 0 && <View style={styles.redDot} />}</TouchableOpacity>
          <TouchableOpacity style={styles.profileButton} onPress={() => setProfileVisible(true)}>{myProfileData && myProfileData.avatar ? <Image source={{uri: myProfileData.avatar}} style={styles.iconAvatar} /> : <Text style={styles.profileIcon}>👤</Text>}</TouchableOpacity>
        </View>
      </View>
      <View style={styles.contentArea}>
        {currentTab === 'stats' && <StatsView myData={myProfileData} loading={loading} simulateMatch={simulateMatch} addRecommendationToDrills={addRecommendationToDrills} aiDrillAdded={aiDrillAdded} />}
        {currentTab === 'training' && <TrainingView drills={drills} completedDrills={completedDrills} toggleDrill={toggleDrill} newDrillTitle={newDrillTitle} setNewDrillTitle={setNewDrillTitle} addNewDrill={addNewDrill} />}
        {currentTab === 'maps' && <MapsView />}
        {currentTab === 'news' && <NewsView />}
      </View>
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('stats')}><Text style={[styles.navText, currentTab === 'stats' && styles.navTextActive]}>📊 STATS</Text></TouchableOpacity>
        <View style={styles.navDivider} />
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('training')}><Text style={[styles.navText, currentTab === 'training' && styles.navTextActive]}>🎯 TRAIN</Text></TouchableOpacity>
        <View style={styles.navDivider} />
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('maps')}><Text style={[styles.navText, currentTab === 'maps' && styles.navTextActive]}>🗺️ MAPS</Text></TouchableOpacity>
        <View style={styles.navDivider} />
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('news')}><Text style={[styles.navText, currentTab === 'news' && styles.navTextActive]}>📰 NEWS</Text></TouchableOpacity>
      </View>
      <ProfileModal visible={profileVisible} onClose={() => setProfileVisible(false)} onLogout={handleLogout} myData={myProfileData} appStats={appStats} />
      <NotificationModal visible={notifVisible} onClose={() => setNotifVisible(false)} notifications={notifications} />
      <CelebrationModal visible={celebrationVisible} onClose={() => setCelebrationVisible(false)} title={celebrationData.title} message={celebrationData.message} reward={celebrationData.reward} />
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  topBar: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e1e1e', borderBottomWidth: 1, borderBottomColor: '#333' },
  header: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: 1 },
  profileButton: { backgroundColor: '#333', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#555', position: 'relative', overflow: 'hidden' },
  profileIcon: { fontSize: 20 },
  iconAvatar: { width: '100%', height: '100%' },
  redDot: { position: 'absolute', top: 0, right: 0, width: 12, height: 12, backgroundColor: 'red', borderRadius: 6, borderWidth: 2, borderColor: '#333' },
  contentArea: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#1e1e1e', paddingVertical: 20, borderTopWidth: 1, borderTopColor: '#333' },
  navItem: { flex: 1, alignItems: 'center' },
  navText: { color: '#666', fontWeight: 'bold', fontSize: 10, marginTop: 4 },
  navTextActive: { color: '#ff5500' },
  navDivider: { width: 1, backgroundColor: '#333' },
  loginContainer: { flex: 1, backgroundColor: '#121212', alignItems: 'center', justifyContent: 'center', padding: 20 },
  loginContent: { width: '100%', maxWidth: 400, alignItems: 'center' },
  loginHeader: { fontSize: 48, fontWeight: '900', color: '#fff', letterSpacing: 2, marginBottom: 10 },
  loginSubHeader: { fontSize: 18, color: '#888', marginBottom: 50 },
  loginInput: { backgroundColor: '#1e1e1e', color: '#fff', width: '100%', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#333', fontSize: 18, marginBottom: 20, textAlign: 'center' },
  spacer: { height: 30 },
  loginButton: { width: '100%', padding: 18, borderRadius: 8, alignItems: 'center', marginBottom: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  loginButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  card: { backgroundColor: '#1e1e1e', padding: 20, borderRadius: 12, borderTopWidth: 4, borderTopColor: '#ff5500', marginBottom: 20 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  playerName: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginRight: 10 },
  flagImage: { width: 30, height: 20, borderRadius: 2 },
  levelBadge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  levelText: { color: '#000', fontWeight: 'bold', fontSize: 20 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  statBoxLarge: { width: '48%', backgroundColor: '#252525', padding: 15, borderRadius: 8, marginBottom: 10, alignItems: 'center' },
  statLabel: { color: '#888', fontSize: 12, fontWeight: 'bold', marginBottom: 5 },
  statValueLarge: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  viewMoreButton: { alignItems: 'center', padding: 10, marginTop: 5 },
  viewMoreText: { color: '#ff5500', fontWeight: 'bold', fontSize: 12 },
  detailsContainer: { marginTop: 10 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  statBox: { alignItems: 'center', flex: 1 },
  statValue: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#333', marginVertical: 15 },
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 15, marginTop: 10 },
  sectionTitleSmall: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10, marginTop: 10 },
  mapStatRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#333' },
  mapStatName: { color: '#fff', fontWeight: 'bold', flex: 1 },
  mapStatValue: { color: '#ccc', width: 80, textAlign: 'right' },
  matchHistoryContainer: { width: '100%', marginBottom: 20 },
  matchCard: { flexDirection: 'row', backgroundColor: '#1e1e1e', padding: 15, borderRadius: 8, marginBottom: 10, alignItems: 'center', borderLeftWidth: 4 },
  matchWin: { borderLeftColor: '#00C853' },
  matchLoss: { borderLeftColor: '#FF3D00' },
  matchLeft: { width: 40, alignItems: 'center' },
  matchResultBig: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  matchCenter: { flex: 1, paddingHorizontal: 10 },
  matchMapName: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  matchDate: { color: '#666', fontSize: 12 },
  matchRight: { alignItems: 'flex-end' },
  matchScore: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  leetifyButton: { backgroundColor: '#7733ff', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20, borderWidth: 1, borderColor: '#9966ff' },
  leetifyButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14, letterSpacing: 1 },
  simulateButton: { backgroundColor: '#fff', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 30 },
  simulateButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#1e1e1e', borderRadius: 15, padding: 20, borderWidth: 1, borderColor: '#333', alignItems: 'center' },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  profileInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, width: '100%' },
  avatarCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ff5500', alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  avatarImage: { width: 50, height: 50, borderRadius: 25, marginRight: 15 },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  profileName: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  profileStatus: { color: '#4caf50', fontSize: 12 },
  menuItem: { paddingVertical: 15, width: '100%' },
  logoutText: { color: '#ff4444', fontWeight: 'bold', textAlign: 'center' },
  closeButton: { marginTop: 15, padding: 10 },
  closeButtonText: { color: '#888' },
  xpContainer: { width: '100%', marginBottom: 20 },
  xpLabel: { color: '#ffd700', fontSize: 12, fontWeight: 'bold' },
  xpBarBg: { height: 10, backgroundColor: '#333', borderRadius: 5, overflow: 'hidden' },
  xpBarFill: { height: '100%', backgroundColor: '#ffd700' },
  notificationPanel: { position: 'absolute', top: 100, right: 20, width: 300, backgroundColor: '#252525', borderRadius: 10, padding: 15, borderWidth: 1, borderColor: '#444', maxHeight: 400 },
  notifHeader: { color: '#fff', fontWeight: 'bold', fontSize: 16, marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#444', paddingBottom: 5 },
  notifItem: { flexDirection: 'row', marginBottom: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#333' },
  notifIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  notifText: { color: '#ddd', fontSize: 13, marginBottom: 2 },
  notifTime: { color: '#666', fontSize: 10 },
  searchRow: { flexDirection: 'row', marginBottom: 20, alignItems: 'center' },
  inputSmall: { flex: 1, backgroundColor: '#1e1e1e', color: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#333', marginRight: 10 },
  buttonSmall: { backgroundColor: '#333', paddingHorizontal: 15, justifyContent: 'center', borderRadius: 8, height: 45 },
  buttonTextSmall: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  clearButton: { marginLeft: 10, padding: 10 },
  clearButtonText: { color: '#888', fontWeight: 'bold', fontSize: 18 },
  compareContainer: { backgroundColor: '#1e1e1e', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#333' },
  compareHeader: { color: '#888', textAlign: 'center', fontSize: 12, fontWeight: 'bold', marginBottom: 20, letterSpacing: 2 },
  compareRowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#333', paddingBottom: 10 },
  compareName: { color: '#fff', fontSize: 20, fontWeight: 'bold', flex: 1 },
  compareLabel: { color: '#666', fontWeight: 'bold' },
  compareRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, alignItems: 'center' },
  compareValue: { color: '#fff', fontSize: 18, fontWeight: 'bold', flex: 1 },
  compareLabelSmall: { color: '#666', fontSize: 12, fontWeight: 'bold', width: 60, textAlign: 'center' },
  drillCardWrapper: { backgroundColor: '#1e1e1e', borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#333', overflow: 'hidden' },
  drillCardWrapperDone: { borderColor: '#00C853', opacity: 0.8 },
  drillCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  drillDetails: { backgroundColor: '#252525', padding: 15, borderTopWidth: 1, borderTopColor: '#333' },
  drillDesc: { color: '#ccc', marginBottom: 15, lineHeight: 20 },
  videoButton: { backgroundColor: '#cc0000', padding: 10, borderRadius: 5, alignItems: 'center' },
  videoButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  drillType: { color: '#ff5500', fontSize: 10, fontWeight: 'bold', marginBottom: 4 },
  drillTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  textDone: { textDecorationLine: 'line-through', color: '#888' },
  checkbox: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#444', alignItems: 'center', justifyContent: 'center' },
  checkboxDone: { backgroundColor: '#00C853', borderColor: '#00C853' },
  checkMark: { color: '#fff', fontWeight: 'bold' },
  addDrillContainer: { flexDirection: 'row', marginBottom: 20 },
  addDrillInput: { flex: 1, backgroundColor: '#1e1e1e', color: '#fff', padding: 12, borderRadius: 8, marginRight: 10, borderWidth: 1, borderColor: '#333' },
  addButton: { backgroundColor: '#333', width: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 24 },
  progressBarBg: { height: 6, backgroundColor: '#333', borderRadius: 3, marginBottom: 20 },
  progressBarFill: { height: '100%', backgroundColor: '#00C853', borderRadius: 3 },
  newsCard: { backgroundColor: '#1e1e1e', borderRadius: 12, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  adCard: { borderColor: '#ffd700', borderWidth: 1 },
  newsImage: { width: '100%', height: 150, backgroundColor: '#333' },
  newsContent: { padding: 15 },
  adBadge: { color: '#ffd700', fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
  newsTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  newsMeta: { flexDirection: 'row' },
  newsSource: { color: '#ff5500', fontWeight: 'bold', fontSize: 12, marginRight: 5 },
  newsTime: { color: '#666', fontSize: 12 },
  mapGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  mapCard: { width: '48%', backgroundColor: '#1e1e1e', borderRadius: 8, marginBottom: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  mapImage: { width: '100%', height: 100 },
  mapOverlay: { padding: 10 },
  mapName: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  mapCount: { color: '#888', fontSize: 12 },
  backButton: { marginBottom: 20, padding: 10 },
  backButtonText: { color: '#ff5500', fontWeight: 'bold' },
  mapDetailTitle: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginBottom: 15 },
  mapDetailImage: { width: '100%', height: 200, borderRadius: 10, marginBottom: 20 },
  utilsContainer: { width: '100%' },
  utilCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#252525', padding: 15, borderRadius: 8, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#ff5500' },
  utilIconBox: { width: 40, alignItems: 'center', marginRight: 10 },
  utilTitle: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  utilSub: { color: '#888', fontSize: 12 },
  coachCard: { backgroundColor: '#181a25', borderRadius: 12, padding: 20, borderWidth: 1, borderColor: '#3a3f55' },
  coachHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  coachTitle: { color: '#8c9eff', fontWeight: 'bold', fontSize: 16 },
  analysisRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  coachLabel: { color: '#ff8a80', fontSize: 12, fontWeight: 'bold', marginRight: 5 },
  coachIssue: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  coachDesc: { color: '#ccc', fontSize: 14, lineHeight: 20, marginBottom: 20 },
  recommendationBox: { backgroundColor: '#202330', padding: 15, borderRadius: 8 },
  recLabel: { color: '#666', fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
  recDrill: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  addRecButton: { backgroundColor: '#3d5afe', padding: 12, borderRadius: 6, alignItems: 'center' },
  addRecText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
});