// =============== CONFIG ===================
const GITHUB_USER = "Adwaita25";
const GITHUB_REPO = "Coding-Solutions";
const LEETCODE_PATH = "Leetcode";
const API_BASE = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${LEETCODE_PATH}`;

// 👉 Add your GitHub personal access token here
// Generate from https://github.com/settings/tokens (fine-grained, read-only, public repos)
const GITHUB_TOKEN = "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"; // replace with your token

let allGithubProblems = [];
let leetcodeProblemMap = new Map();

// Utility to get query parameter
function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

// ================= GITHUB FETCH =================
async function fetchGitHub(url) {
  const res = await fetch(url, {
    headers: {
      Authorization: `token ${GITHUB_TOKEN}`
    }
  });
  if (!res.ok) throw new Error("GitHub API error " + res.status);
  return res.json();
}

// ================= LEETCODE FETCH =================
async function fetchLeetCodeProblems() {
  const LEETCODE_API = "https://leetcode.com/api/problems/all/";
  //const PROXY = "https://corsproxy.io/?";
  const PROXY = "https://api.allorigins.win/raw?url=";

  try {
    const response = await fetch(PROXY + encodeURIComponent(LEETCODE_API));
    const data = await response.json();
    return data.stat_status_pairs.map(p => ({
      num: p.stat.question_id,
      title: p.stat.question__title,
      slug: p.stat.question__title_slug,
      difficulty: ["Easy", "Medium", "Hard"][p.difficulty.level - 1]
    }));
  } catch (err) {
    console.error("Failed to fetch LeetCode problems:", err);
    return [];
  }
}

// ================= HOMEPAGE =================
async function loadHomepage() {
  try {
    const [githubFiles, leetcodeData] = await Promise.all([
      fetchGitHub(API_BASE),
      fetchLeetCodeProblems()
    ]);

    const problemMap = new Map(
      leetcodeData.map(p => [p.title.replace(/ /g, "-").toLowerCase(), p])
    );

    const problemsList = document.getElementById("problems-list");
    const template = document.getElementById("problem-item-template");
    const easyCount = document.getElementById("easy-count");
    const mediumCount = document.getElementById("medium-count");
    const hardCount = document.getElementById("hard-count");
    const solvedCount = document.getElementById("solved-count");
    const totalCount = document.getElementById("total-count");
    const progressBar = document.querySelector(".progress-bar");

    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;

    githubFiles.forEach(file => {
      if (file.type === "file") {
        const fileName = file.name;
        const [num, ...rest] = fileName.split(" ");
        const titleSlug = rest
          .join("-")
          .toLowerCase()
          .replace(/\.js|\.py|\.cpp/g, "");
        const leetcodeProblem = problemMap.get(titleSlug);

        if (leetcodeProblem) {
          const problemItem = template.content
            .cloneNode(true)
            .querySelector(".problem-item");
          problemItem.href = `problem.html?id=${encodeURIComponent(fileName)}`;
          problemItem.querySelector(
            ".title"
          ).textContent = `${leetcodeProblem.num}. ${leetcodeProblem.title}`;
          const difficultyDiv = problemItem.querySelector(".difficulty");
          difficultyDiv.textContent = leetcodeProblem.difficulty;
          difficultyDiv.className += ` ${leetcodeProblem.difficulty.toLowerCase()}`;
          problemsList.appendChild(problemItem);

          switch (leetcodeProblem.difficulty) {
            case "Easy":
              easySolved++;
              break;
            case "Medium":
              mediumSolved++;
              break;
            case "Hard":
              hardSolved++;
              break;
          }
        }
      }
    });

    const totalSolved = easySolved + mediumSolved + hardSolved;
    const totalProblems = leetcodeData.length;
    solvedCount.textContent = totalSolved;
    totalCount.textContent = `/${totalProblems}`;
    easyCount.textContent = easySolved;
    mediumCount.textContent = mediumSolved;
    hardCount.textContent = hardSolved;

    const progress = (totalSolved / totalProblems) * 100;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    progressBar.style.strokeDasharray = circumference;
    progressBar.style.strokeDashoffset =
      circumference - (progress / 100) * circumference;

    document.getElementById("loading").style.display = "none";
  } catch (err) {
    console.error(err);
    document.getElementById("loading").style.display = "none";
    document.getElementById("error").style.display = "block";
  }
}

// ================= PROBLEM PAGE =================
async function loadProblemDetail() {
  try {
    const fileName = getQueryParam("id");
    if (!fileName) {
      document.getElementById("problem-title").innerText =
        "Error: No problem specified.";
      return;
    }

    const [file, leetcodeData] = await Promise.all([
      fetchGitHub(`${API_BASE}/${fileName}`),
      fetchLeetCodeProblems()
    ]);

    const decodedContent = atob(file.content);

    const [num, ...rest] = fileName.split(" ");
    const title = rest.join(" ").replace(/\.js|\.py|\.cpp/g, "");
    const fileExtension = fileName.split(".").pop();

    const leetcodeProblem = leetcodeData.find(
      p => p.num === parseInt(num, 10)
    );
    const difficulty = leetcodeProblem ? leetcodeProblem.difficulty : "N/A";

    document.getElementById(
      "problem-title"
    ).innerText = `${num}. ${title}`;
    document.getElementById(
      "problem-meta"
    ).innerText = `Difficulty: ${difficulty} | Language: ${fileExtension.toUpperCase()}`;

    const codeBlock = document.getElementById("problem-code");
    codeBlock.innerText = decodedContent;
    codeBlock.className = `language-${fileExtension}`;
    if (typeof Prism !== "undefined") {
      Prism.highlightElement(codeBlock);
    }
  } catch (err) {
    console.error(err);
    document.getElementById("problem-title").innerText =
      "Error: Could not load solution.";
    document.getElementById("problem-meta").innerText = "";
    document.getElementById("problem-code").innerText =
      "Failed to load the file content.";
  }
}

// ================= INIT =================
document.addEventListener("DOMContentLoaded", () => {
  if (document.querySelector(".profile-column")) {
    loadHomepage();
  } else if (document.getElementById("problem-title")) {
    loadProblemDetail();
  }
});
