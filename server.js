/*
 * Made by 6ygf | Paradox
 * Support server link: https://discord.gg/xmK5AeeCCb
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const Groq = require('groq-sdk');
const { exec, spawn } = require('child_process');
const open = require('open');
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// --- CONFIG ---
const PORT = 3000;
// Use user provided key or fallback (Note: explicitly using the one from the file)
const GROQ_API_KEY = process.env.GROQ_API_KEY || "your_groq_api_key_here";

const groq = new Groq({ apiKey: GROQ_API_KEY });

app.use(express.static('public'));

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// --- SYSTEM PROMPT ---
const SYS_PROMPT = `
You are Quantum AI.
Current Date: 2090.
Identity: Advanced AI, dry wit, efficient, intense, Quantum themed.
Tasks: Control PC (App, Type, Shutdown), Search, Analyze Links.
Output: JSON-tagged commands only when needed.
Format: ###{"tool": "NAME", "args": "ARGS"}###
Tools: 
- open_app(name): Start any app.
- open_url(url): Open link in browser.
- youtube_search(query): Search YouTube.
- shutdown_pc(): Turn off the computer immediately.
- type_text(text): Type text into the active window.
- read_url(url): Fetch and summarize/read content from a URL.
If user asks to check a link, use read_url.
If user wants intense atmosphere, confirm "Protocol initialized."
`.trim();

let history = [{ role: "system", content: SYS_PROMPT }];

io.on('connection', (socket) => {
    console.log('--- UI CONNECTED ---');
    socket.emit('status', { msg: "SERVER_CONNECTED" });

    socket.on('quantum-input', async (text) => {
        console.log(`User: ${text}`);

        // Handle empty or very short inputs that might cause issues
        if (!text || text.trim().length === 0) return;

        // Add to history
        history.push({ role: "user", content: text });

        try {
            let modelToUse = "openai/gpt-oss-120b";

            try {
                const completion = await groq.chat.completions.create({
                    messages: history,
                    model: modelToUse,
                    temperature: 0.7,
                    max_tokens: 200
                });

                var reply = completion.choices?.[0]?.message?.content;
            } catch (modelError) {
                console.warn(`Model ${modelToUse} failed, falling back to llama3-70b-8192. Error: ${modelError.message}`);
                // Fallback
                const completion = await groq.chat.completions.create({
                    messages: history,
                    model: "llama3-70b-8192",
                    temperature: 0.7,
                    max_tokens: 200
                });
                var reply = completion.choices?.[0]?.message?.content;
            }

            if (!reply) {
                console.error("Groq Empty Reply");
                socket.emit('quantum-reply', { text: "Signal lost, Sir." });
                return;
            }

            console.log(`Quantum: ${reply}`);

            history.push({ role: "assistant", content: reply });
            if (history.length > 20) history = [history[0], ...history.slice(-10)];

            // Parse
            let cleanReply = reply;
            let action = null;

            if (reply.includes("###")) {
                const parts = reply.split("###");
                cleanReply = parts[0];
                try {
                    // Find the JSON part even if there's text after
                    const jsonStart = reply.indexOf("###") + 3;
                    const jsonEnd = reply.lastIndexOf("###");
                    if (jsonEnd > jsonStart) {
                        const jsonStr = reply.substring(jsonStart, jsonEnd);
                        action = JSON.parse(jsonStr);
                    }
                } catch (e) { console.error("JSON Parse Fail", e); }
            }

            // Emit back
            socket.emit('quantum-reply', { text: cleanReply });

            // Execute
            if (action) performAction(action, socket);

        } catch (e) {
            console.error("Groq Error:", e.message);
            socket.emit('quantum-reply', { text: "Neural interface unstable." });
        }
    });

    socket.on('disconnect', () => {
        console.log('--- UI DISCONNECTED ---');
    });
});

async function performAction(action, socket) {
    console.log("EXEC:", action);
    const { tool, args } = action;

    try {
        if (tool === "open_url") {
            open(args);
        } else if (tool === "youtube_search") {
            open(`https://www.youtube.com/results?search_query=${encodeURIComponent(args)}`);
        } else if (tool === "open_app") {
            openAppNative(args);
        } else if (tool === "shutdown_pc") {
            exec("shutdown /s /t 5", (err) => {
                if (err) socket.emit('quantum-reply', { text: "Shutdown override failed." });
                else socket.emit('quantum-reply', { text: "Powering down in 5 seconds." });
            });
        }
        else if (tool === "type_text") {
            // Using PowerShell to simulate keystrokes
            const escaped = args.replace(/"/g, '\\"');
            const psScript = `
            Add-Type -AssemblyName System.Windows.Forms
            [System.Windows.Forms.SendKeys]::SendWait("${escaped}")
            `;
            const ps = spawn('powershell', ['-Command', psScript]);
            ps.on('error', (e) => console.error("Typing failed", e));
        }
        else if (tool === "read_url") {
            try {
                const res = await fetch(args);
                const html = await res.text();
                // Simple tag stripper
                const text = html.replace(/<[^>]*>?/gm, ' ').substring(0, 1000); // First 1000 chars
                socket.emit('quantum-reply', { text: `Link Analysis: ${text}...` });
                history.push({ role: "system", content: `URL Content of ${args}: ${text}` });
            } catch (e) {
                socket.emit('quantum-reply', { text: "Could not access that network node." });
            }
        }
    } catch (e) {
        console.error("Exec Error:", e);
    }
}

function openAppNative(appName) {
    appName = appName.replace(/["']/g, ""); // Clean quotes

    // 1. Direct command map for speed
    const map = {
        "chrome": "start chrome",
        "notepad": "notepad",
        "calc": "calc",
        "calculator": "calc",
        "files": "explorer",
        "explorer": "explorer",
        "cmd": "start cmd",
        "terminal": "start powershell",
        "settings": "start ms-settings:",
        "spotify": "start spotify"
    };

    if (map[appName.toLowerCase()]) {
        exec(map[appName.toLowerCase()], (err) => {
            if (err) console.error("Direct launch failed, trying PS...");
            else return;
        });
    }

    // 2. PowerShell Search (The "2090" fix)
    // This finds the AppID and launches it properly via shell:AppsFolder
    const psScript = `
    $name = "${appName}"
    $app = Get-StartApps | Where-Object { $_.Name -like "*$name*" } | Select-Object -First 1
    if ($app) {
        Write-Host "Found: $($app.Name)"
        Start-Process "shell:AppsFolder\\$($app.AppID)"
    } else {
        Write-Host "Not found"
        # Fallback to direct start
        Start-Process "$name" -ErrorAction SilentlyContinue
    }
    `;

    const ps = spawn('powershell', ['-Command', psScript]);

    ps.stdout.on('data', (data) => {
        console.log(`[AppOpener] ${data.toString().trim()}`);
    });

    ps.stderr.on('data', (data) => {
        // console.error(`[AppOpener Err] ${data}`);
    });
}

server.listen(PORT, () => {
    console.log(`\n[QUANTUM] Online at http://localhost:${PORT}\n`);
    console.log(`System: 2090 Neural Interface Active.`);
});

