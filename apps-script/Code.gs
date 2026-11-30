// 공개 보기로 공유된 레시피 DB의 두 탭만 읽는다.
const recipeSheetUrl = "https://docs.google.com/spreadsheets/d/1g_0uFoFmN2YeK1wRjmXFPwdaXjEjzW1VXIPvzswMrGc/export?format=csv&gid=";

function doGet(e) {
  const callback = e && e.parameter.callback;
  let result;

  try {
    const tabs = UrlFetchApp.fetchAll([
      recipeSheetUrl + "1611506364",
      recipeSheetUrl + "2087093736"
    ]);
    result = {
      schema: 1,
      recipes: readRecipeTab(tabs[0], "요리 이름", 7),
      ingredients: readRecipeTab(tabs[1], "재료 이름", 3)
    };
  } catch (error) {
    console.error(error.message);
    result = { error: "recipe_data_unavailable" };
  }

  const json = JSON.stringify(result);
  if (callback && /^recipeData[0-9]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function readRecipeTab(response, nameHeader, columns) {
  const rows = Utilities.parseCsv(response.getContentText("UTF-8"));
  const header = rows.shift();

  if (!header || header[0].trim() !== "레시피 ID" || header[1] !== nameHeader) {
    throw new Error("레시피 DB의 열 제목을 확인하세요.");
  }

  return rows.filter(row => row[0] && row[1]).map(row => row.slice(0, columns));
}
