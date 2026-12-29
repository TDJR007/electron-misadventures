// src/renderer/src/App.tsx


import { useState, useEffect } from 'react'

type Peer = { hostname: string; ip: string }

function App(): React.JSX.Element {
  const [hovered, setHovered] = useState<'send' | 'receive' | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [sendStatus, setSendStatus] = useState('')
  const [isReceiving, setIsReceiving] = useState(false)
  const [receiveStatus, setReceiveStatus] = useState('')
  const [lastSavedPath, setLastSavedPath] = useState<string | null>(null)
  const [serverInfo, setServerInfo] = useState<{ ip: string; port: number; hostname: string } | null>(null)
  const [peers, setPeers] = useState<Peer[]>([])

  // Start listening for peers when receive side is hovered or active
  useEffect(() => {
    if (hovered === 'receive' || isReceiving) {
      window.api.startListening()
      window.api.onPeersUpdated((updatedPeers) => setPeers(updatedPeers))
    } else {
      window.api.stopListening()
      window.api.offPeersUpdated()
      setPeers([])
    }

    return () => {
      window.api.stopListening()
      window.api.offPeersUpdated()
    }
  }, [hovered, isReceiving])

  const handleSend = async (): Promise<void> => {
    const file = await window.api.openFileDialog()
    if (!file) return

    setIsSending(true)
    setSendStatus('Starting server...')
    try {
      const info = await window.api.startServer(file.filePath)
      setServerInfo(info)
      setSendStatus(`Sharing ${file.fileName}`)
    } catch (error) {
      setIsSending(false)
      setSendStatus(error instanceof Error ? error.message : 'Could not start sharing.')
    }
  }

  const handleReceive = async (peer: Peer): Promise<void> => {
    setIsReceiving(true)
    setReceiveStatus(`Connecting to ${peer.hostname}...`)

    try {
      const result = await window.api.receiveFile(peer.ip)
      if (result.success && result.savedAt) {
        setLastSavedPath(result.savedAt)
        setReceiveStatus(`Saved to: ${result.savedAt}`)
      } else {
        setLastSavedPath(null)
        setReceiveStatus('Cancelled.')
      }
    } catch (error) {
      setReceiveStatus(error instanceof Error ? error.message : 'Could not receive the file.')
    } finally {
      setIsReceiving(false)
    }
  }

  useEffect(() => {
    window.api.onFileGrabbed((info) => {
      setSendStatus(`Grabbed by ${info.hostname}`)
    })
    return () => window.api.offFileGrabbed()
  }, [])

  const handleReset = async (): Promise<void> => {
    await window.api.stopServer()
    setIsSending(false)
    setSendStatus('')
    setServerInfo(null)
  }

  return (
    <div className="relative h-screen w-screen flex flex-col items-center justify-between overflow-hidden bg-[#0a0b10] text-slate-100 select-none">

      {/* Ambient glows */}
      <div className={`absolute inset-0 pointer-events-none transition-opacity duration-700 bg-gradient-to-r from-sky-500/10 via-sky-500/2 to-transparent
        ${hovered === 'send' || isSending ? 'opacity-100' : 'opacity-0'}`} />
      <div className={`absolute inset-0 pointer-events-none transition-opacity duration-700 bg-gradient-to-l from-violet-500/10 via-violet-500/2 to-transparent
        ${hovered === 'receive' || isReceiving ? 'opacity-100' : 'opacity-0'}`} />

      {/* Lightning seam */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
        <div className="w-[1.5px] flex-1 bg-gradient-to-b from-transparent via-white/50 to-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
        <div className="relative w-12 h-36 flex items-center justify-center my-[-2px]">
          <svg className="w-full h-full text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.9)] overflow-visible" viewBox="0 0 40 120" fill="none">
            <polyline points="20,0 12,48 28,72 20,120" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="w-[1.5px] flex-1 bg-gradient-to-t from-transparent via-white/50 to-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
      </div>

      {/* Main content */}
      <div className="relative z-20 flex-1 w-full flex min-w-0 overflow-hidden">

        {/* Send side */}
        <section
          onMouseEnter={() => setHovered('send')}
          onMouseLeave={() => setHovered(null)}
          className="flex-1 min-w-0 h-full flex flex-col items-center justify-center gap-4 cursor-pointer group overflow-hidden px-6"
          onClick={!isSending ? handleSend : undefined}
        >
          {isSending ? (
            <div className="flex flex-col items-center gap-3 w-full px-12 overflow-hidden">
              {serverInfo ? (
                <>
                  <span className="text-sky-400/60 text-[10px] tracking-widest uppercase">broadcasting as</span>
                  <span className="text-sky-300 text-lg font-mono truncate max-w-full">{serverInfo.hostname}</span>
                  <span className="text-sky-400/40 text-[10px] font-mono">{serverInfo.ip}:{serverInfo.port}</span>
                  <div className="flex gap-1 mt-1">
                    <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce [animation-delay:0ms]" />
                    <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1 h-1 rounded-full bg-sky-400 animate-bounce [animation-delay:300ms]" />
                  </div>
                </>
              ) : (
                <span className="text-sky-400/60 text-[10px] tracking-widest uppercase">Starting share...</span>
              )}
              {sendStatus && (
                <span className="text-[10px] text-sky-400 tracking-widest uppercase animate-pulse">
                  {sendStatus}
                </span>
              )}
              {serverInfo && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleReset() }}
                  className="mt-2 text-[10px] text-slate-600 hover:text-red-400 transition-colors tracking-widest uppercase"
                >
                  Cancel
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 transition-transform duration-300 ease-out group-hover:scale-105">
              <span className={`text-2xl font-light tracking-widest uppercase transition-colors duration-300
                ${hovered === 'send' ? 'text-sky-400 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]' : 'text-slate-400'}`}>
                Send
              </span>
              <span className={`text-[10px] tracking-[0.2em] uppercase transition-all duration-300
                ${hovered === 'send' ? 'text-sky-400/70 opacity-100' : 'opacity-0'}`}>
                Click to pick a file
              </span>
              {sendStatus && (
                <span className="text-[10px] text-white tracking-widest uppercase">{sendStatus}</span>
              )}
            </div>
          )}
        </section>

        {/* Receive side */}
        <section
          onMouseEnter={() => setHovered('receive')}
          onMouseLeave={() => setHovered(null)}
          className="flex-1 min-w-0 h-full flex flex-col items-center justify-center gap-4 group overflow-hidden px-6"
        >
          {isReceiving ? (
            <span className="text-violet-400 text-sm tracking-widest uppercase animate-pulse">
              Receiving...
            </span>
          ) : (
            <div className="flex flex-col items-center gap-4 w-full min-w-0 px-12">
              <span className={`text-2xl font-light tracking-widest uppercase transition-colors duration-300
                ${hovered === 'receive' ? 'text-violet-400 drop-shadow-[0_0_12px_rgba(167,139,250,0.5)]' : 'text-slate-400'}`}>
                Receive
              </span>

              {/* Peer list */}
              {hovered === 'receive' && (
                <div className="w-full min-w-0 flex flex-col gap-2 mt-2">
                  {peers.length === 0 ? (
                    <span className="text-center text-[10px] text-slate-600 tracking-widest uppercase animate-pulse">
                      Scanning...
                    </span>
                  ) : (
                    peers.map((peer) => (
                      <button
                        key={peer.ip}
                        type="button"
                        onClick={() => handleReceive(peer)}
                        className="w-full min-w-0 py-2 px-4 border border-violet-500/20 hover:border-violet-400/60 hover:bg-violet-500/10 transition-all duration-200 text-sm text-violet-300 font-mono tracking-wide flex items-center justify-center gap-2 overflow-hidden"
                      >
                        <span className="truncate">{peer.hostname}</span>
                        <span className="text-violet-500/40 text-[10px] shrink-0">{peer.ip}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {receiveStatus && !isReceiving && (
                lastSavedPath ? (
                  <div className="w-full min-w-0 flex flex-col items-center gap-1.5 mt-1">
                    <span
                      className="w-full truncate text-center text-[10px] font-mono text-slate-400"
                      title={lastSavedPath}
                    >
                      {lastSavedPath.split(/[/\\]/).pop() ?? lastSavedPath}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await window.api.revealFile(lastSavedPath)
                        if (!res.ok) {
                          setReceiveStatus(res.error ?? 'Could not open folder.')
                        }
                      }}
                      className="px-3 py-1 border border-violet-400/40 hover:border-violet-300 hover:bg-violet-500/15 text-[10px] text-violet-200 tracking-widest uppercase cursor-pointer transition-colors"
                      title={lastSavedPath}
                    >
                      Open folder
                    </button>
                  </div>
                ) : (
                  <span className="w-full min-w-0 truncate text-center text-[10px] text-white tracking-widest uppercase animate-pulse">
                    {receiveStatus}
                  </span>
                )
              )}
            </div>
          )}
        </section>

      </div>

      {/* {status && (
        <div role="status" className="relative z-20 w-full text-center text-[10px] tracking-widest text-slate-500 pb-4 uppercase">
          {status}
        </div>
      )} */}

    </div>
  )
}

export default App