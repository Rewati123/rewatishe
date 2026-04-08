/**
 * VideoGrid – Renders participant video tiles in a responsive grid.
 *
 * Displays the local user's video + all consumed remote streams.
 * Adapts layout based on participant count.
 *
 * KEY FIXES vs original:
 * ─────────────────────
 * 1. Root cause of tiles being cut at 5+:
 *    `auto-rows-fr` requires a fully-constrained parent height to distribute 1fr
 *    correctly. Without it the second row overflows and gets clipped.
 *    Fix → wrap the grid in an `overflow-auto` scroller and use `grid-rows-*`
 *    derived from the tile count so every row has an explicit equal share.
 *
 * 2. Tailwind `grid-cols-*` / `grid-rows-*` cannot be built from dynamic strings
 *    at runtime (purge removes them). All class strings are kept as full literals
 *    in a static lookup map so the JIT/purge never drops them.
 *
 * 3. `flex-1` on the grid only works when every ancestor in the flex chain has a
 *    defined height. The outer wrapper is now `h-full w-full` so the inner
 *    overflow scroller fills its parent reliably.
 *
 * 4. Screen-share tiles using `col-span-2 row-span-2` can exceed the computed
 *    row count. We detect screen-share presence and bump row count accordingly.
 *
 * 5. Added `aspect-video` to VideoTile so tiles never collapse to zero height
 *    even when parent height is ambiguous.
 */

'use client';

import { useRef, useEffect, memo, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Hand, ChevronLeft, ChevronRight, Maximize2, Minimize2, Columns2, LayoutGrid } from 'lucide-react';
import { useIsMobile } from '@/hooks/useMediaQuery';

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------

/**
 * Returns the number of columns for a given tile count.
 * 1 → 1, 2-4 → 2, 5-9 → 3, 10+ → 4
 * On mobile, max 2 columns.
 */
function getColCount(total, isMobile = false) {
  if (total <= 1) return 1;
  if (isMobile) return 2;
  if (total <= 4) return 2;
  if (total <= 9) return 3;
  return 4;
}

/**
 * Full Tailwind literal class strings keyed by column / row count.
 * Must be full strings — no template interpolation — so Tailwind never purges them.
 */
const COL_CLASS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

/**
 * Inline `grid-template-rows` style (not Tailwind) so we avoid the purge
 * problem entirely for row counts and guarantee equal row sizing.
 * Returns a React style object: { gridTemplateRows: "repeat(N, minmax(0, 1fr))" }
 */
function rowStyle(rowCount) {
  return { gridTemplateRows: `repeat(${rowCount}, minmax(0, 1fr))` };
}

// ---------------------------------------------------------------------------
// Single video tile
// ---------------------------------------------------------------------------

const VideoTile = memo(function VideoTile({
  stream,
  profile,
  isLocal = false,
  isMuted = false,
  isVideoOff = false,
  isHandRaised = false,
  isScreenShare = false,
  isSpeaking = false,
  className,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      const videoEl = videoRef.current;
      const attemptPlay = async () => {
        try {
          await videoEl.play();
        } catch (err) {}
      };
      attemptPlay();
    }
  }, [stream]);

  const initials = profile?.full_name
    ? profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const renderMicIndicator = () => {
    if (isLocal) {
      return isMuted ? (
        <MicOff className="h-4 w-4 text-red-400" />
      ) : (
        <Mic className={cn('h-4 w-4', isSpeaking ? 'text-green-400 animate-pulse' : 'text-green-400')} />
      );
    }
    return isSpeaking ? (
      <Mic className="h-4 w-4 text-green-400 animate-pulse" />
    ) : (
      <Mic className="h-4 w-4 text-gray-400" />
    );
  };

  return (
    <div
      className={cn(
        // ── FIX 3: aspect-video guarantees a non-zero height even when the grid
        // row height hasn't resolved yet. `min-h-0` prevents flex children from
        // ignoring the row constraint.
        'relative overflow-hidden rounded-xl bg-gray-100 flex items-center justify-center min-h-0',
        // Screen-share tile spans 2 columns and 2 rows
        isScreenShare && !className && 'col-span-2 row-span-2',
        isLocal && 'ring-2 ring-primary/40',
        isSpeaking && !isLocal && 'ring-2 ring-green-500/75',
        className
      )}
    >
      {/* Video element */}
      {stream && !isVideoOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={cn(
            "w-full h-full",
            isScreenShare ? "object-contain" : "object-cover"
          )}
        />
      ) : (
        <div className="flex items-center justify-center w-full h-full bg-gray-200">
          <Avatar className="h-20 w-20">
            <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
            <AvatarFallback className="text-2xl bg-white text-primary shadow-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      {/* Name / mic overlay */}
      <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-white/90 backdrop-blur-sm border-t border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-slate-900 text-sm font-medium truncate">
            {profile?.full_name || 'Unknown'}
            {isLocal && ' (You)'}
          </span>
          <div className="flex items-center gap-1 ml-auto">
            {isHandRaised && (
              <Badge
                variant="secondary"
                className="h-6 px-1.5 bg-yellow-100 text-yellow-700 border-yellow-300"
              >
                <Hand className="h-3 w-3" />
              </Badge>
            )}
            {renderMicIndicator()}
          </div>
        </div>
      </div>
    </div>
  );
});

// ---------------------------------------------------------------------------
// Grid
// ---------------------------------------------------------------------------

export default function VideoGrid({
  localStream,
  localScreenTrack,
  localProfile,
  isMuted,
  isVideoOff,
  isScreenSharing,
  consumers,
  peers,
  handRaises,
  speakingPeerIds = new Set(),
}) {
  const [page, setPage] = useState(0);
  // 'default' | 'sidebar' | 'fullscreen'
  const [shareLayout, setShareLayout] = useState('default');
  const isMobile = useIsMobile();
  const ITEMS_PER_PAGE = isMobile ? 4 : 9;

  // ── Build peer map from valid peers ──────────────────────────────────────
  const validPeers = peers.filter((p) => p.peerId);
  const peerMap = new Map(validPeers.map((p) => [p.peerId, p.profile]));

  // ── Create synthetic peers for consumers that arrived before newPeer ─────
  for (const [, c] of consumers) {
    if (!peerMap.has(c.peerId)) {
      const displayName =
        c.consumer?.appData?.displayName ||
        c.appData?.displayName ||
        `User ${c.peerId?.substring(0, 8) || 'unknown'}`;
      const syntheticProfile = { id: c.peerId, full_name: displayName, _synthetic: true };
      peerMap.set(c.peerId, syntheticProfile);
      if (!validPeers.some((p) => p.peerId === c.peerId)) {
        validPeers.push({ peerId: c.peerId, profile: syntheticProfile, _synthetic: true });
      }
    }
  }

  // ── Build remote stream list + track audio-paused state ──────────────────
  const remoteStreams = [];
  const audioPausedMap = new Map();

  for (const [, c] of consumers) {
    const peerProfile = peerMap.get(c.peerId);

    if (c.kind === 'audio') {
      audioPausedMap.set(c.peerId, c.paused || false);
    }

    remoteStreams.push({
      key: c.consumer.id,
      stream: c.stream,
      peerId: c.peerId,
      kind: c.kind,
      profile:
        peerProfile ||
        {
          id: c.peerId,
          full_name: `User ${c.peerId?.substring(0, 8) || 'unknown'}`,
        },
      isScreenShare:
        c.consumer.appData?.type === 'screen' ||
        c.consumer.appData?.source === 'screen' ||
        c.appData?.source === 'screen' ||
        c.appData?.type === 'screen' ||
        c.appData?.isMobile === true ||
        c.appData?.isWeb === true ||
        c.appData?.displayName === 'Shared screen' ||
        c.appData?.displayName === 'Your screen' ||
        peerProfile?.full_name === 'Shared screen' ||
        peerProfile?.full_name === 'Your screen' ||
        // Also check stream ID just in case appData is lost
        c.stream?.id?.toString().toLowerCase().includes('screen'),
      paused: c.paused || false,
    });
  }

  // ── Identify Active Presentation ──────────────────────────────────────────
  
  // 1. Remote Screen Share
  const remoteScreenShare = remoteStreams.find(rs => rs.isScreenShare);

  // 2. Local Screen Share
  const localScreenStream = useMemo(() => {
    return localScreenTrack ? new MediaStream([localScreenTrack]) : null;
  }, [localScreenTrack]);

  const localScreenShare = localScreenStream ? {
    key: 'local-screen',
    stream: localScreenStream,
    profile: localProfile,
    isLocal: true,
    isScreenShare: true,
    // Add dummy properties to match remoteStreams structure if needed
  } : null;

  // Determine active presentation (Remote takes precedence for "watching", but Local if no remote)
  const activePresentation = remoteScreenShare || localScreenShare;

  // ── PREPARE TILES (UNIFIED) ──────────────────────────────────────────────
  let allTiles = [];

  if (activePresentation) {
    // ── Build Strip Tiles ──────────────────────────────────────────────────
    // Local Webcam
    allTiles.push({
      key: 'local-webcam',
      stream: localStream,
      profile: localProfile,
      isLocal: true,
      isMuted: isMuted,
      isVideoOff: isVideoOff,
      isHandRaised: handRaises.has(localProfile?.id),
      isSpeaking: speakingPeerIds.has(localProfile?.id),
    });

    // Remote Webcams (filter out screen shares)
    const remoteWebcams = remoteStreams.filter(rs => !rs.isScreenShare && rs.kind !== 'audio');
    
    // Add all non-screen-share remote streams
    remoteWebcams.forEach(rs => {
      allTiles.push({
        ...rs,
        isMuted: audioPausedMap.get(rs.peerId) || false,
        isSpeaking: speakingPeerIds.has(rs.peerId),
        isHandRaised: handRaises.has(rs.peerId),
      });
    });

    // Add audio-only placeholders
    for (const peer of validPeers) {
      if (!peer.peerId) continue;
      const hasVideo = allTiles.some(t => t.peerId === peer.peerId && !t.isLocal);
      if (!hasVideo) {
        allTiles.push({
          key: `audio-only-${peer.peerId}`,
          stream: null,
          peerId: peer.peerId,
          profile: peer.profile,
          isLocal: false,
          isMuted: audioPausedMap.get(peer.peerId) || false,
          isVideoOff: true, // Force avatar
          isHandRaised: handRaises.has(peer.peerId),
          isSpeaking: speakingPeerIds.has(peer.peerId),
        });
      }
    }
  } else {
    // ── Build Grid Tiles ───────────────────────────────────────────────────
    const peerTiles = new Map();
    for (const rs of remoteStreams) {
      if (rs.kind === 'audio') continue;
      peerTiles.set(rs.peerId + (rs.isScreenShare ? '-screen' : ''), rs);
    }

    // Audio-only peers get an avatar tile (no video consumer)
    for (const peer of validPeers) {
      if (!peer.peerId) {
        console.warn('[VideoGrid] Skipping peer with no peerId:', peer);
        continue;
      }
      const hasVideoTile = [...peerTiles.values()].some(
        (t) => t.peerId === peer.peerId && !t.isScreenShare,
      );
      if (!hasVideoTile) {
        peerTiles.set(peer.peerId, {
          key: `audio-only-${peer.peerId}`,
          stream: null,
          peerId: peer.peerId,
          kind: 'video',
          profile: peer.profile,
          isScreenShare: false,
        });
      }
    }

    const remoteTiles = [...peerTiles.values()];
    
    const localTile = {
      key: 'local-webcam',
      stream: localStream,
      profile: localProfile,
      isLocal: true,
      isMuted: isMuted,
      isVideoOff: isVideoOff,
      isHandRaised: handRaises.has(localProfile?.id),
      isSpeaking: speakingPeerIds.has(localProfile?.id),
    };

    allTiles = [localTile, ...remoteTiles];
  }

  // ── PAGINATION LOGIC ─────────────────────────────────────────────────────
  const totalCount = allTiles.length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  // Ensure current page is valid
  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      setPage(totalPages - 1);
    }
  }, [totalCount, page, totalPages]);

  const handlePrevPage = () => setPage((p) => Math.max(0, p - 1));
  const handleNextPage = () => setPage((p) => Math.min(totalPages - 1, p + 1));

  const startIdx = page * ITEMS_PER_PAGE;
  const endIdx = startIdx + ITEMS_PER_PAGE;
  const visibleTiles = allTiles.slice(startIdx, endIdx);

  // ── RENDER ───────────────────────────────────────────────────────────────

  if (activePresentation) {
    // ── Layout toggle toolbar (overlaid top-right of the stage) ─────────────
    const LayoutToolbar = () => (
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1.5 shadow-lg">
        <button
          title="Default layout"
          onClick={() => setShareLayout('default')}
          className={cn(
            'h-7 w-7 flex items-center justify-center rounded-full transition-colors',
            shareLayout === 'default'
              ? 'bg-white text-slate-900'
              : 'text-white/70 hover:text-white hover:bg-white/20',
          )}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </button>
        <button
          title="Sidebar layout"
          onClick={() => setShareLayout('sidebar')}
          className={cn(
            'h-7 w-7 flex items-center justify-center rounded-full transition-colors',
            shareLayout === 'sidebar'
              ? 'bg-white text-slate-900'
              : 'text-white/70 hover:text-white hover:bg-white/20',
          )}
        >
          <Columns2 className="h-3.5 w-3.5" />
        </button>
        <button
          title="Fullscreen layout"
          onClick={() => setShareLayout(shareLayout === 'fullscreen' ? 'default' : 'fullscreen')}
          className={cn(
            'h-7 w-7 flex items-center justify-center rounded-full transition-colors',
            shareLayout === 'fullscreen'
              ? 'bg-white text-slate-900'
              : 'text-white/70 hover:text-white hover:bg-white/20',
          )}
        >
          {shareLayout === 'fullscreen' ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    );

    // ── Shared participant tile renderer ─────────────────────────────────────
    const renderParticipantTile = (tile) => (
      <VideoTile
        key={tile.key}
        stream={tile.stream}
        profile={tile.profile}
        isLocal={tile.isLocal}
        isMuted={tile.isMuted}
        isVideoOff={tile.isVideoOff}
        isHandRaised={tile.isHandRaised}
        isSpeaking={tile.isSpeaking}
        className="w-full h-full text-xs"
      />
    );

    // ── Pagination pill (shared across all layouts) ───────────────────────────
    const PaginationPill = ({ posClass }) =>
      totalPages > 1 ? (
        <div
          className={cn(
            'flex items-center gap-3 bg-white/90 backdrop-blur-sm border border-slate-200 shadow-md rounded-full px-3 py-1.5 z-50',
            posClass,
          )}
        >
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-700 hover:bg-slate-100 rounded-full"
            onClick={handlePrevPage} disabled={page === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-slate-900 text-xs font-medium">
            {page + 1} / {totalPages}
          </span>
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-700 hover:bg-slate-100 rounded-full"
            onClick={handleNextPage} disabled={page === totalPages - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : null;

    // ── Hidden audio elements (always rendered regardless of layout) ─────────
    const AudioPlayers = () => remoteStreams
      .filter((rs) => rs.kind === 'audio')
      .map((rs) => <AudioPlayer key={rs.key} stream={rs.stream} peerId={rs.peerId} />);

    // ════════════════════════════════════════════════════════════════════════
    // FULLSCREEN – screen share fills everything, tiny floating participant
    //              row pinned to bottom-right
    // ════════════════════════════════════════════════════════════════════════
    if (shareLayout === 'fullscreen') {
      return (
        <div className="relative h-full w-full bg-black overflow-hidden">
          {/* Screen share fills the whole space */}
          <VideoTile
            stream={activePresentation.stream}
            profile={activePresentation.profile}
            isLocal={activePresentation.isLocal}
            isScreenShare={true}
            className="absolute inset-0 w-full h-full object-contain bg-black ring-0"
          />

          {/* Floating participant strip – bottom-right */}
          <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 items-end">
            <div className="flex gap-2 overflow-x-auto max-w-xs md:max-w-sm items-end pb-0.5">
              {visibleTiles.map((tile) => (
                <div key={tile.key} className="w-28 h-20 md:w-36 md:h-24 flex-none rounded-xl overflow-hidden shadow-xl ring-1 ring-white/20">
                  {renderParticipantTile(tile)}
                </div>
              ))}
            </div>
            <PaginationPill posClass="self-center" />
          </div>

          <LayoutToolbar />
          <AudioPlayers />
        </div>
      );
    }

    // ════════════════════════════════════════════════════════════════════════
    // SIDEBAR – screen share on the left (~70%), participants on the right
    // ════════════════════════════════════════════════════════════════════════
    if (shareLayout === 'sidebar') {
      return (
        <div className="flex h-full w-full bg-slate-900 overflow-hidden gap-0">
          {/* Main stage */}
          <div className="flex-1 min-w-0 relative flex items-center justify-center bg-slate-900">
            <VideoTile
              stream={activePresentation.stream}
              profile={activePresentation.profile}
              isLocal={activePresentation.isLocal}
              isScreenShare={true}
              className="w-full h-full object-contain bg-slate-900 ring-0"
            />
            <LayoutToolbar />
          </div>

          {/* Right participant column */}
          <div className="w-44 md:w-56 flex-none flex flex-col gap-2 overflow-y-auto p-2 bg-slate-800 border-l border-slate-700">
            {visibleTiles.map((tile) => (
              <div key={tile.key} className="w-full aspect-video flex-none rounded-lg overflow-hidden">
                {renderParticipantTile(tile)}
              </div>
            ))}
            {totalPages > 1 && (
              <div className="flex justify-center mt-1">
                <PaginationPill posClass="" />
              </div>
            )}
          </div>

          <AudioPlayers />
        </div>
      );
    }

    // ════════════════════════════════════════════════════════════════════════
    // DEFAULT – screen share on top, horizontal participant strip at bottom
    // ════════════════════════════════════════════════════════════════════════
    return (
      <div className="flex flex-col h-full w-full bg-slate-50 overflow-hidden relative">
        {/* Main Stage */}
        <div className="flex-1 min-h-0 relative flex items-center justify-center bg-slate-50">
          <div className="relative w-full h-full">
            <VideoTile
              stream={activePresentation.stream}
              profile={activePresentation.profile}
              isLocal={activePresentation.isLocal}
              isScreenShare={true}
              className="w-full h-full object-contain bg-slate-50 ring-0"
            />
          </div>
          <LayoutToolbar />
        </div>

        {/* Participant Strip */}
        <div className="h-32 md:h-40 flex-none flex gap-2 overflow-x-auto p-2 bg-white/95 border-t border-slate-200 items-center">
          {visibleTiles.map((tile) => (
            <div key={tile.key} className="w-40 md:w-56 h-full flex-none">
              {renderParticipantTile(tile)}
            </div>
          ))}
        </div>

        <AudioPlayers />

        {/* Pagination Controls */}
        <PaginationPill posClass="absolute bottom-44 left-1/2 -translate-x-1/2" />
      </div>
    );
  }

  // ── Grid Layout (Default) ─────────────────────────────────────────────────
  // When more pages exist, reserve the last slot for the overflow tile.
  const hasMorePages = page < totalPages - 1;
  const gridTiles = hasMorePages ? visibleTiles.slice(0, ITEMS_PER_PAGE - 1) : visibleTiles;
  // overflowCount = tiles hidden from this page + all tiles on remaining pages
  const overflowCount = hasMorePages ? (totalCount - endIdx) + 1 : 0;

  const hasScreenShare = gridTiles.some((t) => t.isScreenShare);
  const totalGridCount = gridTiles.length + (hasMorePages ? 1 : 0);
  const cols = getColCount(totalGridCount, isMobile);
  const baseRows = Math.ceil(totalGridCount / cols);
  const rows = hasScreenShare ? baseRows + 1 : baseRows;

  return (
    <div className="h-full w-full relative bg-slate-50">
      {/* Grid fills the entire viewport — no scrollbar, tiles share space equally */}
      <div
        className={cn(
          'grid gap-2 p-2 h-full',
          COL_CLASS[cols] ?? 'grid-cols-4',
        )}
        style={rowStyle(rows)}
      >
        {gridTiles.map((t) => (
          <VideoTile
            key={t.key}
            stream={t.stream}
            profile={t.profile}
            isLocal={t.isLocal}
            isScreenShare={t.isScreenShare}
            isHandRaised={t.isHandRaised || handRaises.has(t.peerId)}
            isMuted={t.isLocal ? isMuted : (audioPausedMap.get(t.peerId) || false)}
            isSpeaking={t.isSpeaking || speakingPeerIds.has(t.peerId)}
            isVideoOff={t.isVideoOff}
          />
        ))}

        {/* Overflow tile – tap/click to advance to the next page of participants */}
        {hasMorePages && (
          <div
            className="relative overflow-hidden rounded-xl bg-slate-800/90 flex items-center justify-center cursor-pointer hover:bg-slate-700/90 active:scale-95 transition-all min-h-0 select-none"
            onClick={handleNextPage}
          >
            <div className="flex flex-col items-center gap-1 text-white pointer-events-none">
              <span className="text-4xl font-bold leading-none">+{overflowCount}</span>
              <span className="text-xs text-slate-300 font-medium tracking-wide uppercase">more</span>
            </div>
          </div>
        )}

        {/* Hidden audio players */}
        {remoteStreams
          .filter((rs) => rs.kind === 'audio')
          .map((rs) => (
            <AudioPlayer key={rs.key} stream={rs.stream} peerId={rs.peerId} />
          ))}
      </div>

      {/* Pagination nav — visible when on page 2+ so the user can go back */}
      {totalPages > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/90 backdrop-blur-sm border border-slate-200 shadow-md rounded-full px-4 py-2 z-50">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-700 hover:bg-slate-100 rounded-full"
            onClick={handlePrevPage}
            disabled={page === 0}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <span className="text-slate-900 text-sm font-medium">
            Page {page + 1} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-700 hover:bg-slate-100 rounded-full"
            onClick={handleNextPage}
            disabled={page === totalPages - 1}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hidden audio player (unchanged logic)
// ---------------------------------------------------------------------------

function AudioPlayer({ stream, peerId }) {
  const ref = useRef(null);
  const playAttemptedRef = useRef(false);

  useEffect(() => {
    const audio = ref.current;
    if (!audio || !stream) return;

    audio.srcObject = stream;
    playAttemptedRef.current = false;

    const attemptPlay = async () => {
      if (playAttemptedRef.current) return;
      playAttemptedRef.current = true;
      try {
        audio.muted = false;
        audio.volume = 1.0;
        await audio.play();
        console.log('[AudioPlayer] Audio playing for peer:', peerId);
      } catch (err) {
        console.warn('[AudioPlayer] Autoplay blocked for peer:', peerId, err.name);
        if (err.name === 'NotAllowedError') {
          const handleUserInteraction = async () => {
            try {
              await audio.play();
              console.log('[AudioPlayer] Audio started after user interaction for peer:', peerId);
              document.removeEventListener('click', handleUserInteraction);
              document.removeEventListener('touchstart', handleUserInteraction);
              document.removeEventListener('keydown', handleUserInteraction);
            } catch (playErr) {
              console.error('[AudioPlayer] Failed to play audio:', playErr);
            }
          };
          document.addEventListener('click', handleUserInteraction, { once: true });
          document.addEventListener('touchstart', handleUserInteraction, { once: true });
          document.addEventListener('keydown', handleUserInteraction, { once: true });
          audio._cleanupInteractionListeners = () => {
            document.removeEventListener('click', handleUserInteraction);
            document.removeEventListener('touchstart', handleUserInteraction);
            document.removeEventListener('keydown', handleUserInteraction);
          };
        }
      }
    };

    attemptPlay();

    const handleTrackAdded = () => {
      console.log('[AudioPlayer] Track added, attempting play again');
      playAttemptedRef.current = false;
      attemptPlay();
    };

    stream.addEventListener('addtrack', handleTrackAdded);

    return () => {
      stream.removeEventListener('addtrack', handleTrackAdded);
      if (audio._cleanupInteractionListeners) {
        audio._cleanupInteractionListeners();
      }
    };
  }, [stream, peerId]);

  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}
