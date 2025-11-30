import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Modal, Image, Linking, Alert } from 'react-native';
// UUSI: Tuodaan muistityökalu
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- DATA ---
const NEWS_ITEMS = [
  { id: 1, title: 's1mple palaa aktiiviseen kokoonpanoon!', source: 'HLTV.org', time: '2h sitten', image: 'https://placehold.co/600x400/1a1a1a/ff5500?text=S1mple', isAd: false, url: 'https://www.hltv.org/' },
  { id: 2, title: 'VOITA UUSI KARAMBIT! (Mainos)', source: 'SkinsMarket', time: 'Sponsoroitu', image: 'https://placehold.co/600x400/2a1a1a/ffd700?text=SKINS', isAd: true, url: 'https://csgostash.com/' },
];

const getFaceitLevel = (elo) => {
  if (elo >= 2001) return { level: 10, color: '#FE1F00' };
  if (elo >= 1701) return { level: 8, color: '#FF5500' };
  if (elo >= 1401) return { level: 6, color: '#FFAF00' };
  if (elo >= 951)  return { level: 3, color: '#00C853' };
  return { level: 1, color: '#EEEEEE' };
};

const analyzePerformance = (data) => {
  if (data.crosshairPlacement > 15) return { issue: 'Tähtäimen sijoittelu', value: `${data.crosshairPlacement}° (Huono)`, drill: 'Yprac - Pre-fire Practice', type: 'PRE-AIM', desc: 'Tähtäimesi heiluu liikaa. Pidä se pään korkeudella.', videoQuery: 'cs2 crosshair placement' };
  if (data.sprayControl < 45) return { issue: 'Spray Control', value: `${data.sprayControl}% (Heikko)`, drill: 'Recoil Master - 15min', type: 'MECHANICS', desc: 'Luotisi leviävät liikaa.', videoQuery: 'cs2 recoil control' };
  if (data.kd < 0.95) return { issue: 'Kaksinkamppailut', value: data.kd, drill: 'DM - Deagle Only', type: 'AIM', desc: 'Häviät 1v1 tilanteita.', videoQuery: 'cs2 aim guide' };
  return { issue: 'Ylläpito', value: 'Hyvä taso', drill: 'Warmup Routine (30min)', type: 'ROUTINE', desc: 'Jatka samaa rataa.', videoQuery: 'cs2 pro warmup' };
};

// --- KOMPONENTIT ---

const LoginScreen = ({ onLogin }) => (
  <View style={styles.loginContainer}>
    <View style={styles.loginContent}>
      <Text style={styles.loginHeader}>CS2 <Text style={{color: '#ff5500'}}>COACH</Text></Text>
      <Text style={styles.loginSubHeader}>Level Up Your Game.</Text>
      <View style={styles.spacer} />
      <TouchableOpacity style={[styles.loginButton, {backgroundColor: '#ff5500'}]} onPress={onLogin}><Text style={styles.loginButtonText}>CONNECT WITH FACEIT</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.loginButton, {backgroundColor: '#171a21'}]} onPress={onLogin}><Text style={styles.loginButtonText}>SIGN IN WITH STEAM</Text></TouchableOpacity>
    </View>
    <StatusBar style="light" />
  </View>
);

const NotificationModal = ({ visible, onClose, notifications }) => (
  <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
    <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
      <View style={styles.notificationPanel}>
        <Text style={styles.notifHeader}>Ilmoitukset</Text>
        {notifications.length === 0 ? (
          <Text style={{color: '#666', textAlign: 'center', marginTop: 20}}>Ei uusia ilmoituksia.</Text>
        ) : (
          <ScrollView>
            {notifications.slice().reverse().map((item) => (
              <View key={item.id} style={styles.notifItem}>
                <View style={[styles.notifIcon, item.type === 'success' ? {backgroundColor: '#00C853'} : item.type === 'coach' ? {backgroundColor: '#3d5afe'} : item.type === 'friend' ? {backgroundColor: '#ff9800'} : {backgroundColor: '#555'}]}>
                  <Text style={{fontSize: 12}}>{item.type === 'success' ? '🏆' : item.type === 'coach' ? '🤖' : item.type === 'friend' ? '👥' : 'ℹ️'}</Text>
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.notifText}>{item.message}</Text>
                  <Text style={styles.notifTime}>{item.time}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </TouchableOpacity>
  </Modal>
);

const ProfileModal = ({ visible, onClose, onLogout, myData, appStats }) => (
  <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>Oma Profiili</Text>
        {myData && (
           <View style={styles.profileInfo}>
             <View style={styles.avatarCircle}><Text style={styles.avatarText}>{myData.nickname.charAt(0)}</Text></View>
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
        <View style={styles.divider} />
        <TouchableOpacity style={styles.menuItem} onPress={onLogout}><Text style={styles.logoutText}>Kirjaudu ulos</Text></TouchableOpacity>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}><Text style={styles.closeButtonText}>Sulje</Text></TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const CelebrationModal = ({ visible, onClose, title, message, reward }) => (
  <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <View style={[styles.modalContent, {borderColor: '#00C853', borderWidth: 2}]}>
        <Text style={{fontSize: 50}}>🎉</Text>
        <Text style={[styles.modalTitle, {color: '#00C853', marginTop: 10}]}>{title}</Text>
        <Text style={{color: '#fff', textAlign: 'center', marginBottom: 10, fontSize: 16}}>{message}</Text>
        {reward && <Text style={{color: '#ffd700', fontSize: 24, fontWeight: 'bold', marginBottom: 20}}>{reward}</Text>}
        <TouchableOpacity style={[styles.addButton, {backgroundColor: '#00C853', width: '100%'}]} onPress={onClose}>
          <Text style={styles.addButtonText}>KUITTAA</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const StatsView = ({ myData, searchedData, searchName, setSearchName, fetchCompareData, loading, addRecommendationToDrills, clearSearch, aiDrillAdded, simulateMatch }) => {
  const myLevel = myData ? getFaceitLevel(myData.elo) : null;
  const analysis = myData ? analyzePerformance(myData) : null;
  const getColor = (val1, val2) => { if (parseFloat(val1) > parseFloat(val2)) return '#00C853'; if (parseFloat(val1) < parseFloat(val2)) return '#FF3D00'; return '#fff'; };
  const TrendArrow = ({ trend }) => { if (trend === 'up') return <Text style={{color: '#00C853', fontSize: 16}}>▲</Text>; if (trend === 'down') return <Text style={{color: '#FF3D00', fontSize: 16}}>▼</Text>; return <Text style={{color: '#888', fontSize: 16}}>-</Text>; };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.searchRow}>
        <TextInput style={styles.inputSmall} placeholder="Vertaa pelaajaan..." placeholderTextColor="#666" onChangeText={setSearchName} value={searchName} returnKeyType="search" onSubmitEditing={fetchCompareData} />
        <TouchableOpacity style={styles.buttonSmall} onPress={fetchCompareData}>{loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.buttonTextSmall}>VERTAA</Text>}</TouchableOpacity>
        {searchedData && (<TouchableOpacity style={styles.clearButton} onPress={clearSearch}><Text style={styles.clearButtonText}>X</Text></TouchableOpacity>)}
      </View>

      {searchedData ? (
        <View style={styles.compareContainer}>
          <Text style={styles.compareHeader}>HEAD TO HEAD</Text>
          <View style={styles.compareRowHeader}>
            <Text style={[styles.compareName, {textAlign: 'left', color: '#ff5500'}]}>MINÄ</Text><Text style={styles.compareLabel}>VS</Text><Text style={[styles.compareName, {textAlign: 'right'}]}>{searchedData.nickname}</Text>
          </View>
          <View style={styles.compareRow}><Text style={[styles.compareValue, {color: getColor(myData.elo, searchedData.elo)}]}>{myData.elo}</Text><Text style={styles.compareLabelSmall}>ELO</Text><Text style={[styles.compareValue, {textAlign: 'right', color: getColor(searchedData.elo, myData.elo)}]}>{searchedData.elo}</Text></View>
          <View style={styles.compareRow}><Text style={[styles.compareValue, {color: getColor(myData.kd, searchedData.kd)}]}>{myData.kd}</Text><Text style={styles.compareLabelSmall}>K/D</Text><Text style={[styles.compareValue, {textAlign: 'right', color: getColor(searchedData.kd, myData.kd)}]}>{searchedData.kd}</Text></View>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
               <View><Text style={styles.playerName}>{myData.nickname}</Text><Text style={{color: '#888', fontSize: 12}}>Live Stats</Text></View>
               <View style={[styles.levelBadge, { backgroundColor: myLevel.color }]}><Text style={styles.levelText}>{myLevel.level}</Text></View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statBox}><Text style={styles.statLabel}>ELO</Text><View style={{flexDirection:'row'}}><Text style={styles.statValue}>{myData.elo} </Text><TrendArrow trend={myData.trends.elo} /></View></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>K/D</Text><View style={{flexDirection:'row'}}><Text style={styles.statValue}>{myData.kd} </Text><TrendArrow trend={myData.trends.kd} /></View></View>
              <View style={styles.statBox}><Text style={styles.statLabel}>WIN %</Text><Text style={styles.statValue}>{myData.winRate}%</Text></View>
            </View>
            <View style={styles.divider} />
            <Text style={styles.sectionTitleSmall}>Advanced Stats</Text>
            <View style={styles.advancedStatRow}><Text style={styles.advLabel}>Spray Accuracy</Text><View style={styles.advBarBg}><View style={[styles.advBarFill, {width: `${myData.sprayControl}%`, backgroundColor: myData.sprayControl > 50 ? '#00C853' : '#FF3D00'}]} /></View><Text style={styles.advValue}>{myData.sprayControl}%</Text></View>
            <View style={styles.advancedStatRow}><Text style={styles.advLabel}>Crosshair Placement</Text><View style={styles.advBarBg}><View style={[styles.advBarFill, {width: `${Math.max(0, 100 - myData.crosshairPlacement*3)}%`, backgroundColor: myData.crosshairPlacement < 10 ? '#00C853' : '#FF3D00'}]} /></View><Text style={styles.advValue}>{myData.crosshairPlacement}°</Text></View>
            <TouchableOpacity style={styles.simulateButton} onPress={simulateMatch}>
               {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.simulateButtonText}>🎮 PELAA OTTELU (Simuloi)</Text>}
            </TouchableOpacity>
          </View>
          <View style={styles.coachCard}>
            <View style={styles.coachHeaderRow}><Text style={styles.coachTitle}>🤖 AI COACH ANALYYSI</Text></View>
            <View style={styles.analysisRow}><Text style={styles.coachLabel}>ONGELMAKOHTA:</Text><Text style={styles.coachIssue}>{analysis.issue} ({analysis.value})</Text></View>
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
              <View style={[styles.recommendationBox, {backgroundColor: '#1b5e20'}]}>
                <Text style={{color: '#fff', fontWeight: 'bold', textAlign: 'center'}}>✅ Treeni lisätty ohjelmaan!</Text>
                <Text style={{color: '#ccc', fontSize: 12, textAlign: 'center'}}>Muista suorittaa se ennen seuraavia pelejä.</Text>
              </View>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
};

const TrainingView = ({ drills, completedDrills, toggleDrill, newDrillTitle, setNewDrillTitle, addNewDrill }) => {
  const [expandedDrill, setExpandedDrill] = useState(null);
  const handleDrillPress = (id) => (expandedDrill === id ? setExpandedDrill(null) : setExpandedDrill(id));
  const openVideo = (query) => Linking.openURL(`https://www.youtube.com/results?search_query=${query}`);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.sectionTitle}>Treeniohjelma</Text>
      <Text style={styles.subHeader}>Tehty: {completedDrills.length} / {drills.length}</Text>
      <View style={styles.progressBarBg}><View style={[styles.progressBarFill, {width: `${(completedDrills.length / Math.max(drills.length, 1)) * 100}%`}]} /></View>
      <View style={styles.addDrillContainer}>
        <TextInput style={styles.addDrillInput} placeholder="+ Lisää oma treeni..." placeholderTextColor="#888" value={newDrillTitle} onChangeText={setNewDrillTitle} returnKeyType="done" onSubmitEditing={addNewDrill} />
        <TouchableOpacity style={styles.addButton} onPress={addNewDrill}><Text style={styles.addButtonText}>+</Text></TouchableOpacity>
      </View>
      {drills.map((drill) => (
        <View key={drill.id} style={[styles.drillCardWrapper, completedDrills.includes(drill.id) && styles.drillCardWrapperDone]}>
          <TouchableOpacity style={styles.drillCardHeader} onPress={() => handleDrillPress(drill.id)}>
            <View><Text style={styles.drillType}>{drill.type}</Text><Text style={[styles.drillTitle, completedDrills.includes(drill.id) && styles.textDone]}>{drill.title}</Text></View>
            <TouchableOpacity style={[styles.checkbox, completedDrills.includes(drill.id) && styles.checkboxDone]} onPress={() => toggleDrill(drill.id)}>
               {completedDrills.includes(drill.id) && <Text style={styles.checkMark}>✓</Text>}
            </TouchableOpacity>
          </TouchableOpacity>
          {expandedDrill === drill.id && (
             <View style={styles.drillDetails}>
               <Text style={styles.drillDesc}>Muista keskittyä tekniikkaan, älä vain nopeuteen.</Text>
               <TouchableOpacity style={styles.videoButton} onPress={() => openVideo(drill.videoQuery || 'cs2 training')}><Text style={styles.videoButtonText}>▶ KATSO OPETUSVIDEO</Text></TouchableOpacity>
             </View>
          )}
        </View>
      ))}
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

// --- PÄÄOHJELMA ---
export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentTab, setCurrentTab] = useState('stats');
  
  // Modals
  const [profileVisible, setProfileVisible] = useState(false);
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [notifVisible, setNotifVisible] = useState(false);
  const [celebrationData, setCelebrationData] = useState({ title: '', message: '', reward: '' });

  // Data & State
  const [appStats, setAppStats] = useState({ level: 1, xp: 0, nextLevelXp: 100 });
  const [myProfileData, setMyProfileData] = useState(null);
  const [searchedProfileData, setSearchedProfileData] = useState(null);
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [drills, setDrills] = useState([{ id: 1, title: 'Mirage Smoke Lineups', type: 'UTILITY', duration: '30 min', videoQuery: 'mirage smokes cs2' }]);
  const [completedDrills, setCompletedDrills] = useState([]);
  const [newDrillTitle, setNewDrillTitle] = useState('');
  const [aiDrillAdded, setAiDrillAdded] = useState(false);

  // --- PERSISTENCE (MUISTI) ---
  
  // 1. LATAUS (Kun sovellus käynnistyy)
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedStats = await AsyncStorage.getItem('appStats');
        const savedDrills = await AsyncStorage.getItem('completedDrills');
        const savedProfile = await AsyncStorage.getItem('myProfileData');
        const savedCustomDrills = await AsyncStorage.getItem('customDrills');
        
        if (savedStats) setAppStats(JSON.parse(savedStats));
        if (savedDrills) setCompletedDrills(JSON.parse(savedDrills));
        if (savedProfile) {
          setMyProfileData(JSON.parse(savedProfile));
          setIsLoggedIn(true); // Kirjaa sisään automaattisesti jos profiili löytyy
        }
        if (savedCustomDrills) setDrills(JSON.parse(savedCustomDrills));

      } catch (e) {
        console.log('Virhe ladatessa tietoja');
      }
    };
    loadData();
  }, []);

  // 2. TALLENNUS (Aina kun tärkeä data muuttuu)
  useEffect(() => {
    const saveData = async () => {
      try {
        await AsyncStorage.setItem('appStats', JSON.stringify(appStats));
        await AsyncStorage.setItem('completedDrills', JSON.stringify(completedDrills));
        await AsyncStorage.setItem('customDrills', JSON.stringify(drills));
        if (myProfileData) {
          await AsyncStorage.setItem('myProfileData', JSON.stringify(myProfileData));
        }
      } catch (e) {
        console.log('Virhe tallennuksessa');
      }
    };
    saveData();
  }, [appStats, completedDrills, myProfileData, drills]);

  // --- LOGIIKKA ---

  const addNotification = (message, type) => {
    const newNotif = { id: Date.now(), message, type, time: 'Juuri nyt' };
    setNotifications(prev => [...prev, newNotif]);
  };

  const gainXp = (amount) => {
    setAppStats(prev => {
      let newXp = prev.xp + amount;
      let newLevel = prev.level;
      let newNextXp = prev.nextLevelXp;

      if (newXp >= newNextXp) {
        newLevel += 1;
        newXp = newXp - newNextXp;
        newNextXp = Math.floor(newNextXp * 1.2);
        addNotification(`LEVEL UP! Olet nyt tasolla ${newLevel}`, 'success');
        setCelebrationData({ title: 'LEVEL UP!', message: `Saavutit tason ${newLevel}. Olet matkalla huipulle.`, reward: 'Palkinto: Premium Badge' });
        setCelebrationVisible(true);
      }
      return { level: newLevel, xp: newXp, nextLevelXp: newNextXp };
    });
  };

  const handleLogin = () => {
    setMyProfileData({ nickname: 'PlayerOne', elo: 1520, trends: { elo: 'steady', kd: 'steady' }, kd: "1.05", winRate: 50, sprayControl: 42, crosshairPlacement: 12 });
    setIsLoggedIn(true);
    setTimeout(() => addNotification("Tervetuloa takaisin! Tavoite: +30 ELO.", 'info'), 1000);
  };
  
  const handleLogout = async () => { 
    setProfileVisible(false); 
    setIsLoggedIn(false); 
    setMyProfileData(null); 
    // Tyhjennetään profiilidata muistista, mutta jätetään XP talteen (valinnainen)
    await AsyncStorage.removeItem('myProfileData');
  };

  const fetchCompareData = () => {
    if (searchName.length === 0) return;
    setLoading(true);
    setTimeout(() => {
      setSearchedProfileData({ nickname: searchName, elo: Math.floor(Math.random() * 2000 + 800), kd: (Math.random() * 1.5 + 0.5).toFixed(2), sprayControl: Math.floor(Math.random() * 80 + 20) });
      setLoading(false);
    }, 600);
  };

  const toggleDrill = (id) => { 
    if (completedDrills.includes(id)) {
      setCompletedDrills(completedDrills.filter(item => item !== id)); 
    } else {
      setCompletedDrills([...completedDrills, id]);
      gainXp(10);
      addNotification("Treeni suoritettu! (+10 XP)", 'success');
    }
  };
  
  const addNewDrill = () => { if (newDrillTitle.length === 0) return; setDrills([...drills, { id: Date.now(), title: newDrillTitle, type: 'CUSTOM', duration: '? min' }]); setNewDrillTitle(''); };
  
  const addRecommendationToDrills = (drillTitle, type, videoQuery) => { 
    setDrills([...drills, { id: Date.now(), title: drillTitle, type: type, duration: 'AI ASSIGNED', videoQuery: videoQuery }]); 
    setAiDrillAdded(true);
    addNotification(`AI Coach lisäsi treenin: ${drillTitle}`, 'coach');
    Alert.alert('Coach', 'Treeni lisätty! Suorita se ja käy pelaamassa.');
    setCurrentTab('training'); 
  };

  const simulateMatch = () => {
    setLoading(true);
    setTimeout(() => {
      const eloChange = Math.floor(Math.random() * 50 - 15); 
      const trainingBonus = completedDrills.length > 0 ? 20 : 0;
      const finalEloChange = eloChange + trainingBonus;
      const newElo = myProfileData.elo + finalEloChange;

      setMyProfileData(prev => ({
        ...prev, elo: newElo, trends: { elo: finalEloChange > 0 ? 'up' : 'down', kd: finalEloChange > 0 ? 'up' : 'down' },
        sprayControl: completedDrills.length > 0 ? Math.min(100, prev.sprayControl + 5) : prev.sprayControl
      }));
      setLoading(false);

      if (finalEloChange > 0 && completedDrills.length > 0) {
         setCelebrationData({ title: 'KEHITYSTÄ!', message: 'Harjoittelu tuottaa tulosta. Tilastot nousussa.', reward: `+${finalEloChange} ELO / +50 XP` });
         setCelebrationVisible(true);
         setCompletedDrills([]);
         addNotification(`Otteluvoitto! (+50 XP)`, 'success');
         gainXp(50);
      } else if (finalEloChange <= 0) {
         Alert.alert('Ottelu hävitty', 'Tällä kertaa ei tullut voittoa. Jatka harjoittelua!');
         addNotification(`Ottelu hävitty (${finalEloChange} ELO)`, 'info');
      } else {
         Alert.alert('Voitto!', `Sait +${finalEloChange} ELO.`);
         addNotification(`Otteluvoitto! (+${finalEloChange} ELO)`, 'success');
         gainXp(20); 
      }
    }, 1000);
  };

  if (!isLoggedIn) return <LoginScreen onLogin={handleLogin} />;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.header}>CS2 <Text style={{color: '#ff5500'}}>COACH</Text></Text>
        <View style={{flexDirection: 'row'}}>
          <TouchableOpacity style={[styles.profileButton, {marginRight: 10}]} onPress={() => setNotifVisible(true)}>
             <Text style={styles.profileIcon}>🔔</Text>
             {notifications.length > 0 && <View style={styles.redDot} />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.profileButton} onPress={() => setProfileVisible(true)}><Text style={styles.profileIcon}>👤</Text></TouchableOpacity>
        </View>
      </View>
      <View style={styles.contentArea}>
        {currentTab === 'stats' && <StatsView myData={myProfileData} searchedData={searchedProfileData} searchName={searchName} setSearchName={setSearchName} fetchCompareData={fetchCompareData} loading={loading} addRecommendationToDrills={addRecommendationToDrills} clearSearch={() => { setSearchedProfileData(null); setSearchName(''); }} aiDrillAdded={aiDrillAdded} simulateMatch={simulateMatch} />}
        {currentTab === 'training' && <TrainingView drills={drills} completedDrills={completedDrills} toggleDrill={toggleDrill} newDrillTitle={newDrillTitle} setNewDrillTitle={setNewDrillTitle} addNewDrill={addNewDrill} />}
        {currentTab === 'news' && <NewsView />}
      </View>
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('stats')}><Text style={[styles.navText, currentTab === 'stats' && styles.navTextActive]}>📊 STATS</Text></TouchableOpacity>
        <View style={styles.navDivider} />
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('training')}><Text style={[styles.navText, currentTab === 'training' && styles.navTextActive]}>🎯 TRAINING</Text></TouchableOpacity>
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
  profileButton: { backgroundColor: '#333', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#555', position: 'relative' },
  profileIcon: { fontSize: 20 },
  redDot: { position: 'absolute', top: 0, right: 0, width: 12, height: 12, backgroundColor: 'red', borderRadius: 6, borderWidth: 2, borderColor: '#333' },
  contentArea: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#1e1e1e', paddingVertical: 20, borderTopWidth: 1, borderTopColor: '#333' },
  navItem: { flex: 1, alignItems: 'center' },
  navText: { color: '#666', fontWeight: 'bold', fontSize: 12 },
  navTextActive: { color: '#ff5500' },
  navDivider: { width: 1, backgroundColor: '#333' },
  loginContainer: { flex: 1, backgroundColor: '#121212', alignItems: 'center', justifyContent: 'center', padding: 20 },
  loginContent: { width: '100%', maxWidth: 400, alignItems: 'center' },
  loginHeader: { fontSize: 48, fontWeight: '900', color: '#fff', letterSpacing: 2, marginBottom: 10 },
  loginSubHeader: { fontSize: 18, color: '#888', marginBottom: 50 },
  spacer: { height: 50 },
  loginButton: { width: '100%', padding: 18, borderRadius: 8, alignItems: 'center', marginBottom: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  loginButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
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
  card: { backgroundColor: '#1e1e1e', padding: 20, borderRadius: 12, borderTopWidth: 4, borderTopColor: '#ff5500', marginBottom: 20 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  playerName: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  levelBadge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  levelText: { color: '#000', fontWeight: 'bold', fontSize: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statBox: { alignItems: 'center' },
  statLabel: { color: '#888', fontSize: 12, fontWeight: 'bold' },
  statValue: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginTop: 5 },
  divider: { height: 1, backgroundColor: '#333', marginVertical: 15 },
  sectionTitleSmall: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 15 },
  advancedStatRow: { marginBottom: 15 },
  advLabel: { color: '#ccc', fontSize: 12, marginBottom: 5 },
  advBarBg: { height: 8, backgroundColor: '#333', borderRadius: 4, overflow: 'hidden', marginBottom: 5 },
  advBarFill: { height: '100%', borderRadius: 4 },
  advValue: { color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'right' },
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
  sectionTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subHeader: { color: '#888', marginBottom: 10 },
  progressBarBg: { height: 6, backgroundColor: '#333', borderRadius: 3, marginBottom: 20 },
  progressBarFill: { height: '100%', backgroundColor: '#00C853', borderRadius: 3 },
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
  newsCard: { backgroundColor: '#1e1e1e', borderRadius: 12, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  adCard: { borderColor: '#ffd700', borderWidth: 1 },
  newsImage: { width: '100%', height: 150, backgroundColor: '#333' },
  newsContent: { padding: 15 },
  adBadge: { color: '#ffd700', fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
  newsTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  newsMeta: { flexDirection: 'row' },
  newsSource: { color: '#ff5500', fontWeight: 'bold', fontSize: 12, marginRight: 5 },
  newsTime: { color: '#666', fontSize: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#1e1e1e', borderRadius: 15, padding: 20, borderWidth: 1, borderColor: '#333', alignItems: 'center' },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  profileInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, width: '100%' },
  avatarCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ff5500', alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  profileName: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  profileStatus: { color: '#4caf50', fontSize: 12 },
  divider: { height: 1, backgroundColor: '#333', width: '100%', marginVertical: 10 },
  menuItem: { paddingVertical: 15, width: '100%' },
  menuText: { color: '#ddd', fontSize: 16 },
  logoutText: { color: '#ff4444', fontWeight: 'bold', textAlign: 'center' },
  closeButton: { marginTop: 15, padding: 10 },
  closeButtonText: { color: '#888' },
  simulateButton: { backgroundColor: '#fff', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20, marginBottom: 10 },
  simulateButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
});