import React, { useEffect, useMemo, useState } from 'react';
import LectureHall3D from './LectureHall3D.jsx';
import './styles.css';

const FT_TO_M = 0.3048;
const M_TO_FT = 1 / FT_TO_M;
const ftToM = (ft) => ft * FT_TO_M;
const mToFt = (m) => m * M_TO_FT;

export default function App() {
  // 'ft' | 'm'
  const [unit, setUnit] = useState('ft');

  // All stored internally in FEET
  const [dimensions, setDimensions] = useState({ L: 30, W: 16, H: 12 });

  const [doorSize, setDoorSize] = useState({ width: 4, height: 8 });   // ft
  const [windowSize, setWindowSize] = useState({ width: 6, height: 5 }); // ft
  const [windowBottom, setWindowBottom] = useState(3.5); // ft

  const [wallConfigs, setWallConfigs] = useState({
    front: [],
    back: [],
    left: [],
    right: []
  });

  const [splitRatio, setSplitRatio] = useState(0.62);
  const [dragging, setDragging] = useState(false);

  // Visualization defaults
  const [showBoxes, setShowBoxes] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showGroups, setShowGroups] = useState(false);
  const [autoHideWalls, setAutoHideWalls] = useState(true);

  const [scheduleType, setScheduleType] = useState('lecture');

  const [numChairs, setNumChairs] = useState(30);
  const [maxChairs, setMaxChairs] = useState(0);

  const [groupMembers, setGroupMembers] = useState(4);

  const [showWhiteboard, setShowWhiteboard] = useState(true);
  const [whiteboardXOffset, setWhiteboardXOffset] = useState(0); // ft
  const [showPresentationTable, setShowPresentationTable] = useState(true);

  // Projector
  const [showProjector, setShowProjector] = useState(false);
  const [projectorOn, setProjectorOn] = useState(false);
  const [screenSize, setScreenSize] = useState({ width: 13, height: 8 }); // ft

  const unitLabel = unit === 'ft' ? 'ft' : 'm';

  // ---- Round values for UI (2 decimals) ----
  const ftToUi = (ftVal) => {
    const raw = unit === 'ft' ? ftVal : ftToM(ftVal);
    const factor = 100;
    return Math.round(raw * factor) / factor;
  };
  const uiToFt = (uiVal) => (unit === 'ft' ? uiVal : mToFt(uiVal));

  const getWallLengthFt = (wall) =>
    wall === 'front' || wall === 'back' ? dimensions.L : dimensions.W;

  const startDrag = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const stopDrag = () => setDragging(false);

  const onDrag = (e) => {
    if (!dragging) return;
    const x = e.clientX;
    const newRatio = Math.max(0.15, Math.min(0.85, x / window.innerWidth));
    setSplitRatio(newRatio);
  };

  function validateWindowVerticalPlacement(bottomFt, heightFt, wallHFt) {
    const marginFt = 0.5;
    const topFt = bottomFt + heightFt;
    if (bottomFt < marginFt) return false;
    if (topFt > wallHFt - marginFt) return false;
    return true;
  }

  const isWindowPlacementValid = useMemo(
    () => validateWindowVerticalPlacement(windowBottom, windowSize.height, dimensions.H),
    [windowBottom, windowSize.height, dimensions.H]
  );

  const addOpening = (wall, type) => {
    if (wall === 'front') {
      alert('Cannot add openings to the front wall (rule).');
      return;
    }

    setWallConfigs((prev) => {
      const arr = [...prev[wall]];
      const doorW_ft = doorSize.width;
      const winW_ft = windowSize.width;
      const addW_ft = type === 'door' ? doorW_ft : winW_ft;

      const wallLen_ft = getWallLengthFt(wall);
      const maxOpeningsWidthFt = Math.max(0, wallLen_ft - 2);

      const usedFt = arr.reduce(
        (s, t) => s + (t === 'door' ? doorW_ft : winW_ft),
        0
      );
      const nextUsedFt = usedFt + addW_ft;

      if (type === 'window' && !isWindowPlacementValid) {
        const marginUi =
          unit === 'ft'
            ? '0.5 ft'
            : `${ftToUi(0.5).toFixed(2)} m`;
        alert(
          `Window vertical position invalid: top & bottom margin must be ≥ ${marginUi}.`
        );
        return prev;
      }

      if (nextUsedFt > maxOpeningsWidthFt + 1e-4) {
        const maxUi = ftToUi(maxOpeningsWidthFt).toFixed(2);
        alert(
          `Cannot add ${type}. Total openings width exceeds allowed (${maxUi} ${unitLabel}).`
        );
        return prev;
      }

      arr.push(type);
      return { ...prev, [wall]: arr };
    });
  };

  const removeLastOpening = (wall) => {
    setWallConfigs((prev) => {
      const arr = [...prev[wall]];
      arr.pop();
      return { ...prev, [wall]: arr };
    });
  };

  const clearWall = (wall) => {
    setWallConfigs((prev) => ({ ...prev, [wall]: [] }));
  };

  const handleDimensionChange = (e) => {
    const { name, value } = e.target;
    const uiVal = parseFloat(value || 0);
    const ftVal = uiToFt(isNaN(uiVal) ? 0 : uiVal);
    setDimensions((prev) => ({ ...prev, [name]: ftVal }));
  };

  const handleSizeChange = (type, field, value) => {
    const uiVal = parseFloat(value || 0);
    const ftVal = uiToFt(isNaN(uiVal) ? 0 : uiVal);
    if (type === 'door') {
      setDoorSize((prev) => ({ ...prev, [field]: ftVal }));
    } else {
      setWindowSize((prev) => ({ ...prev, [field]: ftVal }));
    }
  };

  const handleWindowBottomChange = (e) => {
    const uiVal = parseFloat(e.target.value || 0);
    const ftVal = uiToFt(isNaN(uiVal) ? 0 : uiVal);
    setWindowBottom(ftVal);
  };

  const handleNumChairsChange = (e) => {
    let v = parseInt(e.target.value || 0, 10);
    if (v < 0) v = 0;
    if (maxChairs > 0 && v > maxChairs) v = maxChairs;
    setNumChairs(v);
  };

  const handleWhiteboardOffsetChange = (e) => {
    const uiVal = parseFloat(e.target.value || 0);
    const ftVal = uiToFt(isNaN(uiVal) ? 0 : uiVal);
    setWhiteboardXOffset(ftVal);
  };

  const handleScreenSizeChange = (field, value) => {
    const uiVal = parseFloat(value || 0);
    const ftVal = uiToFt(isNaN(uiVal) ? 0 : uiVal);
    setScreenSize((prev) => ({ ...prev, [field]: ftVal }));
  };

  const maxOpeningsWidthsFt = useMemo(
    () =>
      Object.keys(wallConfigs).reduce((acc, wall) => {
        const wallLen_ft = getWallLengthFt(wall);
        acc[wall] = Math.max(0, wallLen_ft - 2);
        return acc;
      }, {}),
    [dimensions]
  );

  useEffect(() => {
    if (maxChairs > 0 && numChairs > maxChairs) setNumChairs(maxChairs);
  }, [maxChairs, numChairs]);

  const derivedGroupsInfo = useMemo(() => {
    if (scheduleType !== 'group-activity') return null;
    const members = Math.max(2, groupMembers);
    const total = Math.max(0, numChairs);
    const baseGroups = Math.floor(total / members);
    const balance = total % members;
    const groups = balance > members / 2 ? baseGroups + 1 : baseGroups;
    return { members, total, baseGroups, balance, groups };
  }, [scheduleType, groupMembers, numChairs]);

  return (
    <div
      onMouseMove={onDrag}
      onMouseUp={stopDrag}
      onMouseLeave={stopDrag}
      style={{ height: '100vh', width: '100vw', overflow: 'hidden', display: 'flex' }}
    >
      {/* Left: 3D view */}
      <div style={{ width: `${splitRatio * 100}%`, height: '100vh', background: '#c0d0e0' }}>
        <LectureHall3D
          L={ftToM(dimensions.L)}
          W={ftToM(dimensions.W)}
          H={ftToM(dimensions.H)}
          wallConfigs={wallConfigs}
          doorSize={[ftToM(doorSize.width), ftToM(doorSize.height)]}
          windowSize={[ftToM(windowSize.width), ftToM(windowSize.height)]}
          windowBottomFromFloor={ftToM(windowBottom)}
          numChairs={numChairs}
          setMaxChairs={setMaxChairs}
          showBoxes={showBoxes}
          showLabels={showLabels}
          showGroups={showGroups}
          autoHideWalls={autoHideWalls}
          scheduleType={scheduleType}
          groupMembers={groupMembers}
          showWhiteboard={showWhiteboard}
          whiteboardXOffset={whiteboardXOffset}
          showPresentationTable={showPresentationTable}
          showProjector={showProjector}
          projectorOn={projectorOn}
          screenSize={[ftToM(screenSize.width), ftToM(screenSize.height)]}
        />
      </div>

      {/* Splitter */}
      <div
        onMouseDown={startDrag}
        style={{
          width: '12px',
          cursor: 'col-resize',
          background: '#2b2b2b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 40,
          userSelect: 'none'
        }}
      >
        <div style={{ width: 4, height: 60, background: '#555', borderRadius: 4 }} />
      </div>

      {/* Right: Controls */}
      <div
        style={{
          width: `${(1 - splitRatio) * 100}%`,
          padding: 18,
          overflowY: 'auto',
          background: '#f6f8fa'
        }}
      >
        <h2 style={{ marginTop: 0 }}>Smart Lecture Hall — Controls</h2>

        {/* Units toggle */}
        <section style={{ marginBottom: 10 }}>
          <h3>Units</h3>
          <div
            style={{
              display: 'inline-flex',
              border: '1px solid #ccc',
              borderRadius: 999,
              overflow: 'hidden'
            }}
          >
            <button
              type="button"
              onClick={() => setUnit('ft')}
              style={{
                padding: '4px 12px',
                border: 'none',
                cursor: 'pointer',
                background: unit === 'ft' ? '#333' : 'transparent',
                color: unit === 'ft' ? '#fff' : '#333',
                fontSize: 13
              }}
            >
              Feet (ft)
            </button>
            <button
              type="button"
              onClick={() => setUnit('m')}
              style={{
                padding: '4px 12px',
                border: 'none',
                cursor: 'pointer',
                background: unit === 'm' ? '#333' : 'transparent',
                color: unit === 'm' ? '#fff' : '#333',
                fontSize: 13
              }}
            >
              Meters (m)
            </button>
          </div>
        </section>

        {/* Schedule Type */}
        <section>
          <h3>Schedule Type</h3>
          <select value={scheduleType} onChange={(e) => setScheduleType(e.target.value)}>
            <option value="lecture">Lecture</option>
            <option value="exam">Exam</option>
            <option value="group-activity">Group Activity</option>
          </select>
        </section>

        {/* Dimensions */}
        <section style={{ marginTop: 10 }}>
          <h3>Dimensions ({unitLabel})</h3>
          {['L', 'W', 'H'].map((d) => (
            <div key={d} style={{ marginBottom: 6 }}>
              <label>
                <strong>{d}:</strong>{' '}
                <input
                  type="number"
                  name={d}
                  value={ftToUi(dimensions[d])}
                  onChange={handleDimensionChange}
                  style={{ width: 90 }}
                />
              </label>
            </div>
          ))}
        </section>

        {/* Doors */}
        <section style={{ marginTop: 8 }}>
          <h3>Doors ({unitLabel})</h3>
          <label>
            Width:{' '}
            <input
              type="number"
              value={ftToUi(doorSize.width)}
              onChange={(e) => handleSizeChange('door', 'width', e.target.value)}
            />
          </label>
          <label style={{ marginLeft: 10 }}>
            Height:{' '}
            <input
              type="number"
              value={ftToUi(doorSize.height)}
              onChange={(e) => handleSizeChange('door', 'height', e.target.value)}
            />
          </label>
        </section>

        {/* Windows */}
        <section style={{ marginTop: 8 }}>
          <h3>Windows ({unitLabel})</h3>
          <label>
            Width:{' '}
            <input
              type="number"
              value={ftToUi(windowSize.width)}
              onChange={(e) => handleSizeChange('window', 'width', e.target.value)}
            />
          </label>
          <label style={{ marginLeft: 10 }}>
            Height:{' '}
            <input
              type="number"
              value={ftToUi(windowSize.height)}
              onChange={(e) => handleSizeChange('window', 'height', e.target.value)}
            />
          </label>
          <div style={{ marginTop: 6 }}>
            <label>
              Bottom from floor ({unitLabel}):{' '}
              <input
                type="number"
                value={ftToUi(windowBottom)}
                onChange={handleWindowBottomChange}
              />
            </label>
          </div>
          <div
            style={{
              fontSize: 12,
              color: isWindowPlacementValid ? '#555' : 'red',
              marginTop: 6
            }}
          >
            Windows must leave top & bottom margin ≥{' '}
            {unit === 'ft' ? '0.5 ft' : `${ftToUi(0.5).toFixed(2)} m`}. Current:{' '}
            <strong>{isWindowPlacementValid ? 'Valid' : 'Invalid'}</strong>
          </div>
        </section>

        {/* Walls / Openings */}
        <section style={{ marginTop: 12 }}>
          <h3>Walls / Openings (front wall disabled)</h3>
          {['back', 'left', 'right'].map((wall) => {
            const seq = wallConfigs[wall] || [];
            const doorW_ft = doorSize.width;
            const winW_ft = windowSize.width;
            const usedWidthFt = seq.reduce(
              (s, t) => s + (t === 'door' ? doorW_ft : winW_ft),
              0
            );
            const maxOpeningsFt = maxOpeningsWidthsFt[wall];
            const remainingFt = maxOpeningsFt - usedWidthFt;

            const usedUi = ftToUi(usedWidthFt);
            const maxUi = ftToUi(maxOpeningsFt);
            const remainingUi = ftToUi(remainingFt);

            const canAddDoor = remainingFt >= doorW_ft;
            const canAddWindow = remainingFt >= winW_ft;
            const windowDisabled = !isWindowPlacementValid || !canAddWindow;
            const doorDisabled = !canAddDoor;

            return (
              <div
                key={wall}
                style={{
                  border: '1px solid #ddd',
                  padding: 8,
                  marginBottom: 8,
                  borderRadius: 6
                }}
              >
                <strong style={{ textTransform: 'capitalize' }}>{wall} wall</strong>
                <div style={{ marginTop: 6 }}>
                  <button onClick={() => addOpening(wall, 'door')} disabled={doorDisabled}>
                    Add Door
                  </button>
                  <button
                    onClick={() => addOpening(wall, 'window')}
                    style={{ marginLeft: 6 }}
                    disabled={windowDisabled}
                  >
                    Add Window
                  </button>
                  <button
                    onClick={() => removeLastOpening(wall)}
                    style={{ marginLeft: 6 }}
                    disabled={seq.length === 0}
                  >
                    Remove Last
                  </button>
                  <button
                    onClick={() => clearWall(wall)}
                    style={{ marginLeft: 6 }}
                    disabled={seq.length === 0}
                  >
                    Clear
                  </button>
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  Current sequence:{' '}
                  {seq.length === 0 ? (
                    <em>none</em>
                  ) : (
                    seq.map((t, i) => (
                      <span key={i}>
                        {t}
                        {i < seq.length - 1 ? ', ' : ''}
                      </span>
                    ))
                  )}
                </div>
                <div style={{ fontSize: 12 }}>
                  Used width: {usedUi.toFixed(2)} {unitLabel} / Max:{' '}
                  {maxUi.toFixed(2)} {unitLabel} → Remaining:{' '}
                  <strong>
                    {remainingUi.toFixed(2)} {unitLabel}
                  </strong>
                </div>
              </div>
            );
          })}
        </section>

        {/* Visualization */}
        <section style={{ marginTop: 8 }}>
          <h3>Visualization</h3>
          <label>
            <input
              type="checkbox"
              checked={showBoxes}
              onChange={(e) => setShowBoxes(e.target.checked)}
            />{' '}
            Show Boxes
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />{' '}
            Show Labels
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={showGroups}
              onChange={(e) => setShowGroups(e.target.checked)}
            />{' '}
            Show Group Overlays
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={autoHideWalls}
              onChange={(e) => setAutoHideWalls(e.target.checked)}
            />{' '}
            Auto Wall Hiding
          </label>
        </section>

        {/* Chairs */}
        <section style={{ marginTop: 10 }}>
          <h3>Chairs</h3>
          <div>
            Max chair capacity: <strong>{maxChairs}</strong>
          </div>
          <label>
            Number of chairs{' '}
            <input
              type="number"
              value={numChairs}
              onChange={handleNumChairsChange}
              min="0"
              max={maxChairs}
            />
          </label>
        </section>

        {/* Group Activity extras */}
        {scheduleType === 'group-activity' && (
          <section style={{ marginTop: 10 }}>
            <h3>Group Activity</h3>
            <label>
              Members per group{' '}
              <input
                type="number"
                value={groupMembers}
                min="2"
                onChange={(e) =>
                  setGroupMembers(Math.max(2, parseInt(e.target.value || 2, 10)))
                }
              />
            </label>
            <div
              style={{
                fontSize: 12,
                color: '#555',
                marginTop: 6
              }}
            >
              Total={derivedGroupsInfo?.total ?? 0}, members/group=
              {derivedGroupsInfo?.members ?? 0}, balance=
              {derivedGroupsInfo?.balance ?? 0} → groups=
              {derivedGroupsInfo?.groups ?? 0}
            </div>
          </section>
        )}

        {/* Whiteboard */}
        <section style={{ marginTop: 10 }}>
          <h3>Whiteboard</h3>
          <label>
            <input
              type="checkbox"
              checked={showWhiteboard}
              onChange={(e) => setShowWhiteboard(e.target.checked)}
            />{' '}
            Show Whiteboard
          </label>
          <br />
          {showWhiteboard && (
            <label>
              Move left/right ({unitLabel}){' '}
              <input
                type="number"
                value={ftToUi(whiteboardXOffset)}
                onChange={handleWhiteboardOffsetChange}
              />
            </label>
          )}
        </section>

        {/* Lecturer Table */}
        <section style={{ marginTop: 10 }}>
          <h3>Lecturer Table</h3>
          <button
            onClick={() => setShowPresentationTable((prev) => !prev)}
            disabled={scheduleType !== 'lecture'}
          >
            {showPresentationTable ? 'Remove Lecturer Table' : 'Add Lecturer Table'}
          </button>
          <div style={{ fontSize: 12, marginTop: 4 }}>
            Only in lecture schedule. Table uses 3 ft height, 6 ft length, 4 ft width, placed on
            presentation boxes, left side, with small gap from walls and no overlap with chairs.
          </div>
        </section>

        {/* Projector Screen size */}
        <section style={{ marginTop: 10 }}>
          <h3>Projector Screen ({unitLabel})</h3>
          <label>
            Screen Width{' '}
            <input
              type="number"
              value={ftToUi(screenSize.width)}
              onChange={(e) => handleScreenSizeChange('width', e.target.value)}
            />
          </label>
          <br />
          <label>
            Screen Height{' '}
            <input
              type="number"
              value={ftToUi(screenSize.height)}
              onChange={(e) => handleScreenSizeChange('height', e.target.value)}
            />
          </label>
        </section>

        {/* Projector visibility + ON/OFF */}
        <section style={{ marginTop: 10 }}>
          <h3>Projector</h3>
          <label>
            <input
              type="checkbox"
              checked={showProjector}
              onChange={(e) => setShowProjector(e.target.checked)}
            />{' '}
            Show Projector
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={projectorOn}
              onChange={(e) => setProjectorOn(e.target.checked)}
              disabled={!showProjector}
            />{' '}
            Projector ON
          </label>
        </section>

        <div style={{ height: 50 }} />
      </div>
    </div>
  );
}
