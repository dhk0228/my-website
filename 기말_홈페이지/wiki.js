let recipes = [];
let recipeOrder = [];
let currentPage = "home";
let previousPage = "home";
let previousButton = null;
let randomIndex = -1;

function byId(id) {
  return document.getElementById(id);
}

function showPage(id) {
  if (id == currentPage) return;
  byId(currentPage).hidden = true;
  byId(id).hidden = false;
  currentPage = id;

  for (let button of document.querySelectorAll("nav button")) {
    button.className = "";
    button.removeAttribute("aria-current");
  }
  let menu = byId("nav-" + id);
  if (menu) {
    menu.className = "active";
    menu.setAttribute("aria-current", "page");
  }
  window.scrollTo(0, 0);
  byId(id).querySelector("h1").focus();
}

function mealTime(recipe) {
  let text = "1인분";
  if (recipe.minutes) text += " · " + recipe.minutes + "분";
  return text;
}

function setPhoto(image, recipe, alt) {
  image.alt = alt;
  image.hidden = !recipe.photo;
  image.onerror = function () { image.hidden = true; };
  if (recipe.photo) {
    image.src = "./img/" + encodeURIComponent(recipe.photo);
  } else {
    image.removeAttribute("src");
  }
}

function addText(parent, tag, value) {
  let item = document.createElement(tag);
  item.textContent = value;
  parent.appendChild(item);
  return item;
}

// 첫 화면, 전체 목록, 검색 결과에서 같은 요리 카드를 사용한다.
function addCard(container, index) {
  let recipe = recipes[index];
  let card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.onclick = function () { showRecipe(index); };
  let photo = document.createElement("img");
  setPhoto(photo, recipe, "");
  card.appendChild(photo);
  addText(card, "strong", recipe.name);
  addText(card, "span", mealTime(recipe)).className = "meta";
  container.appendChild(card);
}

function startWiki() {
  let names = [];
  for (let i = 0; i < recipes.length; i++) {
    recipeOrder.push(i);
    if (i < 3) addCard(byId("home-cards"), i);
    for (let name of recipes[i].ingredients) {
      if (names.indexOf(name) == -1) names.push(name);
    }
  }
  recipeOrder.sort(function (a, b) {
    return recipes[a].name.localeCompare(recipes[b].name, "ko");
  });
  names.sort();
  for (let name of names) {
    let label = document.createElement("label");
    label.className = "choice";
    let box = document.createElement("input");
    box.type = "checkbox";
    box.value = name;
    label.appendChild(box);
    addText(label, "span", name);
    byId("choices").appendChild(label);
  }

  setPhoto(byId("cover-photo"), recipes[0], "");
  byId("cover-name").textContent = recipes[0].name;
  byId("cover-time").textContent = mealTime(recipes[0]) + " →";
  byId("cover").hidden = false;
  byId("home-recipes").hidden = false;
  byId("load-status").hidden = true;
  for (let button of document.querySelectorAll("[data-needs-recipes]")) {
    button.disabled = false;
  }
  findByName();
  filterIngredients();
}

function searchText(text) {
  return text.trim().split(" ").join("").toLowerCase();
}

function findByName() {
  let query = searchText(byId("recipe-query").value);
  let results = byId("all-cards");
  results.textContent = "";
  let count = 0;
  for (let index of recipeOrder) {
    if (searchText(recipes[index].name).indexOf(query) != -1) {
      addCard(results, index);
      count++;
    }
  }

  byId("list-count").textContent = "총 " + count + "가지 요리";
  if (count == 0) byId("list-count").textContent = "일치하는 레시피가 없어요.";
}

function initials(text) {
  let letters = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  let result = "";
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i) - 44032; // 한글 음절은 '가'부터 초성마다 588자씩 이어진다.
    if (code >= 0 && code < 11172) {
      result += letters[Math.floor(code / 588)];
    } else {
      result += text[i];
    }
  }
  return result;
}

function filterIngredients() {
  let query = searchText(byId("ingredient-query").value);
  let matches = 0;
  for (let label of byId("choices").children) {
    let name = searchText(label.firstElementChild.value);
    label.hidden = name.indexOf(query) == -1 && initials(name).indexOf(query) != 0;
    if (!label.hidden) matches++;
  }
  byId("ingredient-empty").hidden = matches > 0;
}

function findRecipes() {
  let selected = [];
  for (let box of document.querySelectorAll("#choices input")) {
    if (box.checked) selected.push(box.value);
  }
  let results = byId("results");
  results.textContent = "";
  if (selected.length == 0) {
    byId("result-count").textContent = "재료를 한 가지 이상 골라 주세요.";
    return;
  }
  let count = 0;
  for (let index of recipeOrder) {
    let matches = true;
    for (let name of selected) {
      if (recipes[index].ingredients.indexOf(name) == -1) {
        matches = false;
        break;
      }
    }
    if (matches) {
      addCard(results, index);
      count++;
    }
  }
  byId("result-count").textContent = count + "가지 요리";
  if (count == 0) byId("result-count").textContent = "고른 재료를 모두 쓰는 레시피가 없어요.";
}

function fillFeature(page, recipe) {
  setPhoto(byId(page + "-photo"), recipe, recipe.name);
  byId(page + "-name").textContent = recipe.name;
  byId(page + "-time").textContent = mealTime(recipe) + (recipe.difficulty ? " · " + recipe.difficulty : "");
  byId(page + "-note").textContent = recipe.note;
  byId(page + "-note").hidden = !recipe.note;
}

function openRandom() {
  pickRandom();
  showPage("random");
}

function pickRandom() {
  let level = byId("random-level").value;
  let candidates = [];
  for (let i = 0; i < recipes.length; i++) {
    if (!level || recipes[i].difficulty == level) candidates.push(i);
  }
  let count = candidates.length;
  byId("random-feature").hidden = count == 0;
  byId("random-status").textContent = "";
  if (count == 0) {
    randomIndex = -1;
    byId("random-status").textContent = "이 난이도에 등록된 레시피가 없어요.";
    return;
  }

  // 같은 난이도에 다른 요리가 있으면 직전 추천을 뺀다.
  let previous = candidates.indexOf(randomIndex);
  if (count > 1 && previous != -1) candidates.splice(previous, 1);
  randomIndex = candidates[Math.floor(Math.random() * candidates.length)];
  fillFeature("random", recipes[randomIndex]);
  byId("again").disabled = count == 1;
  if (count == 1) byId("random-status").textContent = "이 조건의 레시피는 1개예요.";
}

function showRecipe(index) {
  let recipe = recipes[index];
  if (!recipe) return;
  previousPage = currentPage;
  previousButton = document.activeElement;
  fillFeature("detail", recipe);
  byId("amounts").textContent = "";
  byId("steps").textContent = "";
  for (let i = 0; i < recipe.ingredients.length; i++) {
    addText(byId("amounts"), "li", (recipe.ingredients[i] + " " + recipe.amounts[i]).trim());
  }
  for (let step of recipe.steps) {
    if (step.trim()) addText(byId("steps"), "li", step.trim());
  }
  showPage("detail");
}

function goBack() {
  showPage(previousPage);
  if (previousButton) previousButton.focus();
}
