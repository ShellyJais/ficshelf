const express = require("express");
const cors = require("cors");
const cheerio = require("cheerio");

const app = express();
app.use(cors());
app.use(express.json());

// This is the main route — Ficshelf will call this with an AO3 URL
app.get("/fetch-fic", async (req, res) => {
  const { url } = req.query;

  // Make sure a URL was actually provided
  if (!url || !url.includes("archiveofourown.org")) {
    return res.status(400).json({ error: "Please provide a valid AO3 URL" });
  }

  try {
    // Fetch the AO3 page pretending to be a real browser
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
    });

    if (!response.ok) {
      return res.status(502).json({ error: "AO3 didn't respond. Try again in a moment." });
    }

    const html = await response.text();

    // Load the HTML so we can pick out the bits we want
    const $ = cheerio.load(html);

    // --- Extract all the fic details ---

    const title = $("h2.title.heading").text().trim();

    const author = $("h3.byline.heading a").map((_, el) => $(el).text().trim()).get().join(", ");

    const fandoms = $("dd.fandom.tags a").map((_, el) => $(el).text().trim()).get();

    const rating = $("dd.rating.tags a").first().text().trim();

    const warnings = $("dd.warning.tags a").map((_, el) => $(el).text().trim()).get();

    const relationships = $("dd.relationship.tags a").map((_, el) => $(el).text().trim()).get();

    const characters = $("dd.character.tags a").map((_, el) => $(el).text().trim()).get();

    const additionalTags = $("dd.freeform.tags a").map((_, el) => $(el).text().trim()).get();

    const summary = $("div.summary.module blockquote").text().trim();

    const wordCountRaw = $("dd.words").text().trim().replace(/,/g, "");
    const wordCount = parseInt(wordCountRaw) || 0;

    const chaptersRaw = $("dd.chapters").text().trim();

    const completionStatus = $("dt.chapters").length
      ? chaptersRaw.includes("?")
        ? "Ongoing"
        : "Complete"
      : "Unknown";

    const language = $("dd.language").text().trim();

    const publishedDate = $("dd.published").text().trim();

    const updatedDate = $("dd.status").text().trim();

    // Send everything back as clean JSON
    res.json({
      title,
      author,
      fandoms,
      rating,
      warnings,
      relationships,
      characters,
      additionalTags,
      summary,
      wordCount,
      chapters: chaptersRaw,
      completionStatus,
      language,
      publishedDate,
      updatedDate,
      url,
    });

  } catch (error) {
    console.error("Error fetching fic:", error);
    res.status(500).json({ error: "Something went wrong. Try again in a moment." });
  }
});

// Health check — just to confirm the server is alive
app.get("/", (req, res) => {
  res.json({ status: "Ficshelf backend is running!" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Ficshelf backend running on port ${PORT}`);
});
