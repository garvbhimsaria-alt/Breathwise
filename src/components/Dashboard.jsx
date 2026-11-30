import React from 'react';
import { 
  Wind, 
  MapPin, 
  AlertTriangle, 
  ShieldAlert, 
  ShieldCheck, 
  Clock, 
  Sparkles, 
  Activity, 
  Calendar, 
  MessageSquare, 
  ChevronRight, 
  Database,
  Thermometer,
  Droplets,
  HelpCircle,
  ArrowUpRight,
  SlidersHorizontal,
  RefreshCw,
  AlertCircle,
  Home
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/mockData';

export default function Dashboard({ 
  currentCity, 
  userProfile, 
  engineOutput,
  activeScenarioId,
  onSelectScenario,
  onOpenLocationModal, 
  onNavigateToTab,
  onAskAiQuestion 
}) {
  const aqiResult = engineOutput?.aqiResult || {
    status: 'VALID',
    category: 'Good',
    color: '#10B981',
    bgColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    textColor: '#065F46',
    healthImpact: 'Air quality is satisfactory.'
  };

  const precautionCards = engineOutput?.precautionCards || [];

  // Determine time-of-day greeting
  const getGreeting = () => {
    const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const isDataMissing = aqiResult.status === 'MISSING' || aqiResult.status === 'INVALID';
  const isDataStale = aqiResult.status === 'STALE';

  // Circular SVG Arc Gauge geometry (260° sweep, open at bottom)
  const gaugeRadius = 74;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeArcLength = gaugeCircumference * (260 / 360);
  const numericAqi = isDataMissing ? 0 : Math.min(Math.max(Number(aqiResult.aqi) || 0, 0), 500);
  const gaugeFillFraction = isDataMissing ? 0 : Math.max(numericAqi / 500, numericAqi > 0 ? 0.06 : 0);
  const gaugeFilledLength = gaugeArcLength * gaugeFillFraction;

  // Theme helper for precaution cards (Teal, Sky Blue, Amber, Purple)
  const getPrecautionTheme = (card, idx) => {
    const key = `${card.id || ''} ${card.title || ''}`.toLowerCase();
    if (key.includes('mask') || key.includes('outdoor')) {
      return { accent: '#0D9488', iconBg: 'rgba(13, 148, 136, 0.12)', Icon: ShieldCheck };
    }
    if (key.includes('ventilation') || key.includes('window')) {
      return { accent: '#0284C7', iconBg: 'rgba(2, 132, 199, 0.12)', Icon: Wind };
    }
    if (key.includes('exercise') || key.includes('physical') || key.includes('workout')) {
      return { accent: '#D97706', iconBg: 'rgba(217, 119, 6, 0.12)', Icon: Activity };
    }
    if (key.includes('home') || key.includes('purifier') || key.includes('indoor')) {
      return { accent: '#7C3AED', iconBg: 'rgba(124, 58, 237, 0.12)', Icon: Home };
    }
    const fallbacks = [
      { accent: '#0D9488', iconBg: 'rgba(13, 148, 136, 0.12)', Icon: ShieldCheck },
      { accent: '#0284C7', iconBg: 'rgba(2, 132, 199, 0.12)', Icon: Wind },
      { accent: '#D97706', iconBg: 'rgba(217, 119, 6, 0.12)', Icon: Activity },
      { accent: '#7C3AED', iconBg: 'rgba(124, 58, 237, 0.12)', Icon: Home }
    ];
    return fallbacks[idx % fallbacks.length];
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Greeting & Location Context Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px'
      }}>
        <div>
          <h1 className="heading-gradient" style={{
            fontSize: '2.1rem',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.2
          }}>
            {getGreeting()}, {userProfile.name || 'Friend'}
          </h1>
          <p style={{ fontSize: '0.925rem', color: '#6B878D', marginTop: '4px' }}>
            CPCB rule-based atmospheric guidance tailored to your daily schedule and profile.
          </p>
        </div>

        {/* Location & Data Provenance Card */}
        <div 
          onClick={onOpenLocationModal}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenLocationModal(); } }}
          aria-label={`Change location, currently set to ${currentCity.name}`}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.78)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.9)',
            borderRadius: '16px',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 6px 24px rgba(16, 46, 53, 0.06)',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: '#F3F8F6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#102E35'
          }}>
            <MapPin size={18} color="#20464A" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontWeight: 700, fontSize: '0.925rem', color: '#102E35' }}>
                {currentCity.name}
              </span>
              <span style={{
                fontSize: '0.675rem',
                backgroundColor: currentCity.isScenarioSimulated 
                  ? '#F5F3FF' 
                  : (currentCity.isLiveData ? '#ECFDF5' : '#FFF7ED'),
                color: currentCity.isScenarioSimulated 
                  ? '#7C3AED' 
                  : (currentCity.isLiveData ? '#065F46' : '#C2410C'),
                border: `1px solid ${currentCity.isScenarioSimulated 
                  ? '#DDD6FE' 
                  : (currentCity.isLiveData ? '#A7F3D0' : '#FFEDD5')}`,
                padding: '1px 6px',
                borderRadius: '9999px',
                fontWeight: 700
              }}>
                {currentCity.isScenarioSimulated 
                  ? `${currentCity.scenarioLabel}` 
                  : (currentCity.isLiveData ? 'Live Station' : 'Sample Data')}
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#6B878D' }}>
              {currentCity.isLiveData && currentCity.liveStation
                ? `${currentCity.liveStation}${currentCity.liveDistanceKm != null ? ` • ${currentCity.liveDistanceKm} km ${currentCity.locationSource === 'ip-estimated' ? 'from approximate IP area' : currentCity.locationSource === 'auto' ? 'from detected location' : 'from selected city center'}` : ''}`
                : (currentCity.region || 'Region')} • Click to switch city
            </div>
          </div>
        </div>
      </div>

      {/* Decision Engine CPCB Scenario Switcher */}
      {(import.meta.env.DEV || new URLSearchParams(window.location.search).get('debug') === 'true') && <>
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #C5DDD7',
        borderRadius: '16px',
        padding: '12px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SlidersHorizontal size={16} color="#20464A" />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#102E35' }}>
            Decision Engine Testing Controller:
          </span>
          <span style={{ fontSize: '0.725rem', color: '#6B878D' }}>
            (CPCB NAQI Standard Breakpoints)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {SCENARIO_PRESETS.map((s) => {
            const isSelected = activeScenarioId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectScenario(s.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: isSelected ? 700 : 500,
                  backgroundColor: isSelected ? s.color : '#F3F8F6',
                  color: isSelected ? '#FFFFFF' : '#102E35',
                  border: `1px solid ${isSelected ? s.color : '#E2ECE9'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {s.label} {s.aqi !== null ? `(${s.aqi})` : ''}
              </button>
            );
          })}

          {activeScenarioId !== 'current' && (
            <button
              onClick={() => onSelectScenario('current')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                borderRadius: '8px',
                fontSize: '0.725rem',
                color: '#6B878D',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              <RefreshCw size={11} />
              Reset
            </button>
          )}
        </div>
      </div>
      </>}

      {/* Hero AQI Status Card */}
      <div 
        className="card dashboard-hero-card"
        style={{
          borderLeft: `6px solid ${aqiResult.color}`,
          borderRadius: '24px',
          padding: '28px'
        }}
      >
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 300px) 1fr',
          gap: '32px',
          alignItems: 'center'
        }} className="aqi-hero-grid">
          
          {/* Left: AQI Number & Circular SVG Arc Gauge */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '22px 18px',
            borderRadius: '22px',
            background: `linear-gradient(160deg, ${aqiResult.bgColor} 0%, rgba(255, 255, 255, 0.85) 100%)`,
            border: `1.5px solid ${aqiResult.borderColor}`,
            boxShadow: `0 10px 28px ${aqiResult.color}18`
          }}>
            <div style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: aqiResult.textColor,
              marginBottom: '8px',
              maxWidth: '220px',
              lineHeight: 1.25
            }}>
              {currentCity.isLiveData 
                ? (currentCity.liveAqiLabel || 'BreatheWise AQI Estimate (CPCB methodology)') 
                : 'CPCB Air Quality Index'}
            </div>

            <div style={{ position: 'relative', width: '184px', height: '164px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg
                width="184"
                height="184"
                viewBox="0 0 184 184"
                aria-hidden="true"
                style={{ overflow: 'visible' }}
              >
                {/* Background Track Arc */}
                <circle
                  cx="92"
                  cy="92"
                  r={gaugeRadius}
                  fill="none"
                  stroke="rgba(16, 46, 53, 0.09)"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={`${gaugeArcLength} ${gaugeCircumference}`}
                  transform="rotate(140 92 92)"
                />
                {/* Active AQI Arc */}
                {!isDataMissing && (
                  <circle
                    cx="92"
                    cy="92"
                    r={gaugeRadius}
                    fill="none"
                    stroke={aqiResult.color}
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={`${gaugeFilledLength} ${gaugeCircumference}`}
                    transform="rotate(140 92 92)"
                    style={{
                      filter: `drop-shadow(0 0 8px ${aqiResult.color}66)`,
                      transition: 'stroke-dasharray 0.7s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                  />
                )}
              </svg>

              {/* Center Metric & Category Badge */}
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                paddingTop: '10px'
              }}>
                <div style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: isDataMissing ? '1.35rem' : '3.35rem',
                  fontWeight: 800,
                  lineHeight: 1.05,
                  color: aqiResult.color,
                  letterSpacing: '-0.04em'
                }}>
                  {isDataMissing ? 'Unavailable' : aqiResult.aqi}
                </div>

                <div style={{
                  fontSize: '0.825rem',
                  fontWeight: 800,
                  color: aqiResult.textColor,
                  padding: '3px 12px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.92)',
                  boxShadow: '0 2px 8px rgba(16, 46, 53, 0.08)',
                  border: `1px solid ${aqiResult.borderColor}`,
                  marginTop: '6px'
                }}>
                  {aqiResult.category}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.775rem', color: aqiResult.textColor, fontWeight: 500, marginTop: '4px' }}>
              {aqiResult.valid ? (
                <>Primary concern: <strong>{currentCity.primaryPollutant || 'Particulates'}</strong>{currentCity.liveSubIndices && currentCity.primaryPollutant ? ` (Sub-index ${currentCity.liveSubIndices[currentCity.primaryPollutant.toLowerCase().replace(/[^a-z0-9]/g, '')] ?? aqiResult.aqi})` : ''}</>
              ) : (
                <span>{currentCity.liveAqiLabel || 'Individual pollutant telemetry displayed below'}</span>
              )}
            </div>
          </div>

          {/* Right: Explanation & Pollutant Breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Outdated / Stale or Missing Data Warning Banner */}
            {isDataStale && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                color: '#92400E',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} color="#D97706" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Outdated Sensor Data:</strong> This reading was recorded {aqiResult.lastUpdatedText}. Winter inversion conditions shift rapidly; exercise heightened personal caution.
                </span>
              </div>
            )}

            {isDataMissing && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: '#F3F8F6',
                border: '1px solid #C5DDD7',
                color: '#102E35',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} color="#20464A" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Sensor Offline:</strong> Reliable air quality telemetry is currently unavailable. BreatheWise does not invent numbers; we recommend default winter morning precautions.
                </span>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#102E35' }}>
                  What this means according to CPCB guidelines:
                </span>
              </div>
              <p style={{
                fontSize: '0.925rem',
                color: '#3D5A60',
                lineHeight: 1.55
              }}>
                {aqiResult.healthImpact}
              </p>
            </div>

            {/* Pollutant Metrics Strip */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
              gap: '10px'
            }}>
              <div style={{
                backgroundColor: '#F3F8F6',
                border: '1px solid #E2ECE9',
                borderRadius: '12px',
                padding: '10px 12px'
              }}>
                <div style={{ fontSize: '0.725rem', fontWeight: 600, color: '#6B878D' }}>PM2.5</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#102E35' }}>
                  {currentCity.pm25 !== null ? currentCity.pm25 : '—'} <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>{currentCity.pollutantUnits?.pm25 || 'µg/m³'}</span>
                </div>
                <div style={{ fontSize: '0.675rem', color: currentCity.pm25 > 60 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                  {currentCity.liveSubIndices?.pm25 !== undefined 
                    ? `Sub-index: ${currentCity.liveSubIndices.pm25}` 
                    : (currentCity.pm25 !== null ? (currentCity.pm25 > 60 ? 'Above Guide' : 'Moderate') : 'Offline')}
                </div>
              </div>

              <div style={{
                backgroundColor: '#F3F8F6',
                border: '1px solid #E2ECE9',
                borderRadius: '12px',
                padding: '10px 12px'
              }}>
                <div style={{ fontSize: '0.725rem', fontWeight: 600, color: '#6B878D' }}>PM10</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#102E35' }}>
                  {currentCity.pm10 !== null ? currentCity.pm10 : '—'} <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>{currentCity.pollutantUnits?.pm10 || 'µg/m³'}</span>
                </div>
                <div style={{ fontSize: '0.675rem', color: currentCity.pm10 > 100 ? '#EA580C' : '#10B981', fontWeight: 600 }}>
                  {currentCity.liveSubIndices?.pm10 !== undefined 
                    ? `Sub-index: ${currentCity.liveSubIndices.pm10}` 
                    : (currentCity.pm10 !== null ? 'Coarse dust' : 'Offline')}
                </div>
              </div>

              <div style={{
                backgroundColor: '#F3F8F6',
                border: '1px solid #E2ECE9',
                borderRadius: '12px',
                padding: '10px 12px'
              }}>
                <div style={{ fontSize: '0.725rem', fontWeight: 600, color: '#6B878D' }}>Nitrogen NO2</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#102E35' }}>
                  {currentCity.no2 !== null ? currentCity.no2 : '—'} <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>{currentCity.pollutantUnits?.no2 || 'µg/m³'}</span>
                </div>
                <div style={{ fontSize: '0.675rem', color: '#6B878D', fontWeight: 500 }}>
                  {currentCity.liveSubIndices?.no2 !== undefined 
                    ? `Sub-index: ${currentCity.liveSubIndices.no2}` 
                    : 'Traffic emission'}
                </div>
              </div>

              <div style={{
                backgroundColor: '#F3F8F6',
                border: '1px solid #E2ECE9',
                borderRadius: '12px',
                padding: '10px 12px'
              }}>
                <div style={{ fontSize: '0.725rem', fontWeight: 600, color: '#6B878D' }}>Weather</div>
                {currentCity.temp !== null && currentCity.temp !== undefined ? (
                  <>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#102E35', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {currentCity.temp}°C
                    </div>
                    <div style={{ fontSize: '0.675rem', color: '#6B878D', fontWeight: 500 }}>
                      Humidity: {currentCity.humidity !== null && currentCity.humidity !== undefined ? `${currentCity.humidity}%` : 'Unavailable'}{currentCity.windSpeed != null ? ` • Wind: ${currentCity.windSpeed} km/h` : ''}{currentCity.weatherProvider ? ` • Weather: ${currentCity.weatherProvider}` : ''}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#7E989C' }}>
                      —
                    </div>
                    <div style={{ fontSize: '0.675rem', color: '#7E989C', fontWeight: 500 }}>
                      Weather unavailable
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Additional Gases Breakdown (CO, SO2, O3, NH3) */}
            {currentCity.isLiveData && (currentCity.co != null || currentCity.so2 != null || currentCity.o3 != null || currentCity.nh3 != null) && (
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '0.75rem',
                color: '#3D5A60',
                backgroundColor: '#F3F8F6',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #E2ECE9'
              }}>
                <span style={{ fontWeight: 700, color: '#102E35' }}>Additional telemetry:</span>
                {currentCity.co != null && (
                  <span>
                    CO: <strong>{currentCity.co} {currentCity.pollutantUnits?.co || 'mg/m³'}</strong>
                    {currentCity.liveSubIndices?.co !== undefined ? ` (Sub-index ${currentCity.liveSubIndices.co})` : ''}
                  </span>
                )}
                {currentCity.so2 != null && (
                  <span>
                    • SO₂: <strong>{currentCity.so2} {currentCity.pollutantUnits?.so2 || 'µg/m³'}</strong>
                    {currentCity.liveSubIndices?.so2 !== undefined ? ` (Sub-index ${currentCity.liveSubIndices.so2})` : ''}
                  </span>
                )}
                {currentCity.o3 != null && (
                  <span>
                    • O₃: <strong>{currentCity.o3} {currentCity.pollutantUnits?.o3 || 'µg/m³'}</strong>
                    {currentCity.liveSubIndices?.o3 !== undefined ? ` (Sub-index ${currentCity.liveSubIndices.o3})` : ''}
                  </span>
                )}
                {currentCity.nh3 != null && (
                  <span>
                    • NH₃: <strong>{currentCity.nh3} {currentCity.pollutantUnits?.nh3 || 'µg/m³'}</strong>
                    {currentCity.liveSubIndices?.nh3 !== undefined ? ` (Sub-index ${currentCity.liveSubIndices.nh3})` : ''}
                  </span>
                )}
              </div>
            )}

            {/* Data Source & Timestamp Notice */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              color: '#6B878D',
              borderTop: '1px solid #E2ECE9',
              paddingTop: '10px',
              flexWrap: 'wrap',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <Clock size={14} color="#7E989C" />
                <span>
                  Source: <strong>{currentCity.dataSource || 'Demo Air Quality Network'}</strong>
                  {currentCity.liveMeasurementTime ? ` • Measured: ${new Date(currentCity.liveMeasurementTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                  {' • '}{aqiResult.lastUpdatedText || 'Updated recently'}
                </span>
                {currentCity.liveAttribution && (
                  <div style={{ fontSize: '0.7rem', color: '#7E989C', width: '100%', marginTop: '2px' }}>
                    {currentCity.liveAttribution}
                  </div>
                )}
                {currentCity.isLiveData && (
                  <>
                    <div style={{ fontSize: '0.675rem', color: '#7E989C', width: '100%', marginTop: '2px', fontStyle: 'italic' }}>
                      * Ambient outdoor monitoring station telemetry; does not represent filtered indoor air inside your home or room.
                    </div>
                    <div style={{ fontSize: '0.675rem', color: '#7E989C', width: '100%', marginTop: '2px', fontStyle: 'italic' }}>
                      * {currentCity.averagingPeriodNote || 'Recent observation; official CPCB AQI requires 24-hr averaging with minimum 16 hours of monitoring (67% observation coverage).'}
                    </div>
                  </>
                )}
              </div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: currentCity.isScenarioSimulated 
                  ? '#7C3AED' 
                  : (currentCity.isLiveData ? '#065F46' : '#C2410C'),
                fontWeight: 600
              }}>
                <span>● {currentCity.isScenarioSimulated 
                  ? `Simulated ${currentCity.scenarioLabel}` 
                  : (currentCity.isLiveData ? 'Verified Station Telemetry' : 'Clearly Labelled Sample Scenario')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explainable Personalized Precaution Cards Grid (Generated by Rule Engine) */}
      <div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '14px'
        }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#102E35' }}>
              Engine-Generated Precautions
            </h2>
            <p style={{ fontSize: '0.825rem', color: '#6B878D' }}>
              Logical rules evaluated against {currentCity.name}'s CPCB reading and your profile preferences
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab('routine')}
            className="btn btn-secondary"
            style={{ fontSize: '0.8rem', padding: '6px 12px' }}
          >
            <span>View Reimagined Day</span>
            <ChevronRight size={14} />
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px'
        }}>
          {precautionCards.map((card, idx) => {
            const theme = getPrecautionTheme(card, idx);
            const CardIcon = theme.Icon;
            return (
              <div
                key={card.id}
                className="card card-interactive"
                style={{
                  padding: '20px',
                  borderRadius: '18px',
                  borderLeft: `4px solid ${theme.accent}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: theme.iconBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <CardIcon size={18} color={theme.accent} />
                      </div>
                      <div style={{ fontSize: '0.725rem', fontWeight: 700, color: '#3D5A60', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {card.title}
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.675rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      backgroundColor: card.severity === 'emergency' ? '#FEF2F2' : (card.severity === 'high' ? '#FFF7ED' : '#F3F8F6'),
                      color: card.severity === 'emergency' ? '#7F1D1D' : (card.severity === 'high' ? '#C2410C' : '#102E35'),
                      border: '1px solid #E2ECE9',
                      whiteSpace: 'nowrap'
                    }}>
                      {card.status}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.925rem', fontWeight: 700, color: '#102E35', marginBottom: '8px', lineHeight: 1.4 }}>
                    {card.action}
                  </div>

                  <p style={{ fontSize: '0.8rem', color: '#3D5A60', lineHeight: 1.45, marginBottom: '10px' }}>
                    <strong>Why?</strong> {card.reason}
                  </p>
                </div>

                <div style={{
                  backgroundColor: 'rgba(243, 248, 246, 0.85)',
                  borderRadius: '10px',
                  padding: '8px 10px',
                  fontSize: '0.75rem',
                  color: '#6B878D',
                  border: '1px solid rgba(226, 236, 233, 0.8)'
                }}>
                  <span style={{ fontWeight: 600, color: '#20464A' }}>Alternative: </span>
                  <span>{card.alternative}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prominent Shortcut to the AI Assistant */}
      <div 
        className="shimmer-dark-banner"
        style={{
          borderRadius: '24px',
          padding: '28px',
          color: '#FFFFFF',
          border: '1px solid rgba(141, 224, 195, 0.25)',
          boxShadow: '0 12px 34px rgba(16, 46, 53, 0.18)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Subtle Floating Mint Particles */}
        <span aria-hidden="true" style={{ position: 'absolute', top: '22%', right: '14%', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#8DE0C3', animation: 'floatParticle 4.2s ease-in-out infinite', pointerEvents: 'none' }} />
        <span aria-hidden="true" style={{ position: 'absolute', top: '58%', right: '24%', width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#A7F3D0', animation: 'floatParticle 5.5s ease-in-out infinite 1s', pointerEvents: 'none' }} />
        <span aria-hidden="true" style={{ position: 'absolute', bottom: '20%', right: '9%', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'rgba(141, 224, 195, 0.5)', animation: 'floatParticle 6s ease-in-out infinite 0.5s', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              backgroundColor: 'rgba(141, 224, 195, 0.2)',
              color: '#8DE0C3',
              padding: '3px 10px',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <Sparkles size={14} />
              AI Assistant Ready
            </span>
            <span style={{ fontSize: '0.75rem', color: '#7E989C' }}>
              • Rule-Based Air Quality Companion
            </span>
          </div>

          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '8px' }}>
            Have questions about today’s smog or your schedule?
          </h3>
          <p style={{ fontSize: '0.9rem', color: '#C5DDD7', maxWidth: '680px', marginBottom: '20px', lineHeight: 1.5 }}>
            BreatheWise AI is designed to personalize recommendations, interpret air quality reports, and guide your daily decisions during severe pollution events.
          </p>

          {/* Quick Clickable Suggested Questions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
            {[
              'How should I plan my day when AQI is high?',
              'Is it safe to exercise outdoors today?',
              'What precautions should I take during my commute?'
            ].map((question, i) => (
              <button
                key={i}
                onClick={() => onAskAiQuestion(question)}
                style={{
                  backgroundColor: 'rgba(32, 70, 74, 0.8)',
                  color: '#E2ECE9',
                  border: '1px solid rgba(141, 224, 195, 0.3)',
                  padding: '8px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{question}</span>
                <ArrowUpRight size={14} color="#8DE0C3" />
              </button>
            ))}
          </div>

          <button
            onClick={() => onNavigateToTab('assistant')}
            className="btn btn-accent"
            style={{ padding: '12px 22px', fontSize: '0.925rem' }}
          >
            <MessageSquare size={18} />
            <span>Open BreatheWise AI Chat</span>
          </button>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .aqi-hero-grid {
            grid-template-columns: 1fr !important;
            gap: 18px !important;
          }
        }
        @media (max-width: 640px) {
          .dashboard-hero-card {
            padding: 18px !important;
            border-radius: 18px !important;
          }
          .heading-gradient {
            font-size: 1.55rem !important;
          }
        }
      `}</style>
    </div>
  );
}
