fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
    method: 'POST',
    headers: { 
        'Content-Type': 'application/json',
        'X-goog-api-key': 'YOUR_API_KEY'
    },
    body: JSON.stringify({ contents: [{ parts: [{ text: "Explain how AI works in a few words" }] }] })
}).then(r => r.json()).then(console.log).catch(console.error);
