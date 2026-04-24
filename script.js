async function sendData() {
    const input = document.getElementById("input").value;

    const dataArray = input.split(",").map(item => item.trim());

    try {
        const res = await fetch("https://bfhl-api-project-3.onrender.com/bfhl", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ data: dataArray })
        });

        const result = await res.json();

        document.getElementById("output").innerText =
            JSON.stringify(result, null, 2);

    } catch (error) {
        document.getElementById("output").innerText =
            "❌ API Error. Check backend.";
    }
}