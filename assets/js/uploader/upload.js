const USERNAME = document.getElementById("upload-config").dataset.username || "";
const categoryPickers = new Map();

const OWN_WORK_LICENSES = [
  ["self|cc-by-sa-4.0", "Creative Commons Attribution ShareAlike 4.0"],
  ["self|cc-by-sa-3.0", "Creative Commons Attribution ShareAlike 3.0"],
  ["self|cc-by-4.0", "Creative Commons Attribution 4.0"],
  ["self|cc-by-3.0", "Creative Commons Attribution 3.0"],
  ["self|Cc-zero", "Creative Commons CC0 Waiver (release all rights, like public domain)"],
];

const NOT_OWN_WORK_LICENSES = [
  ["", "I know the license", true],
  ["cc-by-sa-4.0", "Creative Commons Attribution ShareAlike 4.0"],
  ["cc-by-sa-3.0", "Creative Commons Attribution ShareAlike 3.0"],
  ["cc-by-sa-2.5", "Creative Commons Attribution ShareAlike 2.5"],
  ["cc-by-4.0", "Creative Commons Attribution 4.0"],
  ["cc-by-3.0", "Creative Commons Attribution 3.0"],
  ["cc-by-2.5", "Creative Commons Attribution 2.5"],
  ["Cc-zero", "Creative Commons CC0 Waiver (release all rights, like public domain)"],
  ["FAL", "Free Art License"],
  ["subst:template 2|flickrreview|subst:uwl", "Image from Flickr and I do not know the license"],
  ["subst:template 2|cc-by-sa-2.0|flickrreview", "Uploaded to Flickr under Creative Commons Attribution ShareAlike 2.0"],
  ["subst:template 2|cc-by-2.0|flickrreview", "Uploaded to Flickr under Creative Commons Attribution 2.0"],
  ["", "Public domain:", true],
  ["PD-old-100", "Author died more than 100 years ago"],
  ["PD-old-100-1923", "Author died more than 100 years ago AND the work was published before 1923"],
  ["PD-old-70-1923", "Author died more than 70 years ago AND the work was published before 1923"],
  ["PD-old-70|Unclear-PD-US-old-70", "Author died more than 70 years ago BUT the work was published after 1923"],
  ["PD-Art", "Reproduction of a painting or other 2D work that is in the public domain because of its age"],
  ["PD-US", "First published in the United States before 1923"],
  ["PD-US-no notice", "First published in the United States between 1923 and 1977 without a copyright notice"],
  ["PD-USGov", "Original work of the US Federal Government"],
  ["PD-USGov-NASA", "Original work of NASA"],
  ["PD-USGov-Military-Navy", "Original work of the US Military Navy"],
  ["PD-ineligible", "Too simple to be copyrighted"],
  ["subst:Template 2|PD-textlogo|Trademarked", "Logo with only simple text (wordmark)"],
  ["", "Other alternatives:", true],
  ["subst:uwl", "I don't know what the license is"],
  ["Copyrighted free use", "Copyrighted, but may be used for any purpose, including commercially"],
  ["Attribution", "May be used for any purpose, including commercially, if the copyright holder is properly attributed"],
];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function updateStepIndicator(step) {
  document.querySelectorAll(".step-dot").forEach((dot, index) => {
    dot.classList.toggle("active", index === step - 1);
  });
}

function showStagingStep() {
  document.querySelector(".step-1-2").classList.add("d-none");
  document.querySelector(".step-4").classList.add("d-none");
  document.querySelector(".step-3").classList.remove("d-none");
  updateStepIndicator(2);
  updateUploadButtonState();
}

function showResultsStep() {
  document.querySelector(".step-1-2").classList.add("d-none");
  document.querySelector(".step-3").classList.add("d-none");
  document.querySelector(".step-4").classList.remove("d-none");
  updateStepIndicator(3);
}

function updateUploadButtonState() {
  const button = document.getElementById("upload-button");
  if (button) {
    button.disabled = pickedFiles.length === 0;
  }
}

function fillLicenseOptions(select, ownWork, selectedValue = "") {
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "None selected";
  select.appendChild(placeholder);

  const licenses = ownWork ? OWN_WORK_LICENSES.map((l) => [l[0], l[1], false]) : NOT_OWN_WORK_LICENSES;
  licenses.forEach(([value, label, disabled]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    if (disabled) option.disabled = true;
    option.selected = value === selectedValue && !disabled;
    select.appendChild(option);
  });
}

function updateRights(card) {
  const ownWork = card.querySelector('input[type="radio"][value="own-work"]').checked;
  const authorBlock = card.querySelector('[data-block="author"]');
  const sourceBlock = card.querySelector('[data-block="source"]');
  const declaration = card.querySelector('[data-block="declaration"]');
  const authorInput = card.querySelector('[data-field="author"]');
  const sourceInput = card.querySelector('[data-field="source"]');
  const licenseSelect = card.querySelector('[data-field="license"]');
  const selectedLicense = licenseSelect.value;

  if (ownWork) {
    authorInput.value = `[[User:${USERNAME} |${USERNAME}]]`;
    sourceInput.value = "{{own}}";
    authorBlock.classList.add("d-none");
    sourceBlock.classList.add("d-none");
    declaration.classList.remove("d-none");
  } else {
    authorInput.value = "";
    sourceInput.value = "";
    authorBlock.classList.remove("d-none");
    sourceBlock.classList.remove("d-none");
    declaration.classList.add("d-none");
  }
  fillLicenseOptions(licenseSelect, ownWork, ownWork ? selectedLicense : "");
}

function validateDateInput(input) {
  if (!input.value) return true;
  const selected = new Date(input.value + "T00:00:00");
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (selected.getTime() > today.getTime()) {
    window.alert("The date created must be less than or equal to today's date.");
    input.value = new Date().toISOString().slice(0, 10);
    return false;
  }
  return true;
}

function createCategoryPicker() {
  const wrapper = document.createElement("div");
  wrapper.className = "position-relative";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "form-control";
  input.placeholder = "Type a category name, e.g. Nature";
  input.dataset.field = "category-input";

  const suggestions = document.createElement("div");
  suggestions.className = "category-suggestions d-none";

  const chips = document.createElement("div");
  chips.className = "category-chips";

  wrapper.append(input, suggestions, chips);

  const categories = [];
  let debounceTimer = null;

  function renderChips() {
    chips.innerHTML = "";
    categories.forEach((category, index) => {
      const chip = document.createElement("span");
      chip.className = "badge rounded-pill text-bg-light border d-inline-flex align-items-center gap-2 py-2 px-3";
      chip.textContent = category.replace(/^Category:/, "");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn-close btn-close-sm";
      remove.setAttribute("aria-label", "Remove category");
      remove.addEventListener("click", () => {
        categories.splice(index, 1);
        renderChips();
      });
      chip.appendChild(remove);
      chips.appendChild(chip);
    });
  }

  function addCategory(value) {
    let category = value.trim();
    if (!category) return;
    if (!category.toLowerCase().startsWith("category:")) {
      category = "Category:" + category;
    }
    if (!categories.includes(category)) {
      categories.push(category);
      renderChips();
    }
  }

  function renderSuggestions(results) {
    suggestions.innerHTML = "";
    results.forEach((title) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-suggestion";
      button.textContent = title;
      button.addEventListener("click", () => {
        addCategory(title);
        input.value = "";
        suggestions.classList.add("d-none");
      });
      suggestions.appendChild(button);
    });
    suggestions.classList.toggle("d-none", results.length === 0);
  }

  async function searchCategories(query) {
    if (query.trim().length < 3) {
      suggestions.classList.add("d-none");
      return;
    }
    try {
      const url =
        "https://commons.wikimedia.org/w/api.php?action=opensearch&format=json&origin=*&formatversion=2&namespace=14&limit=10&search=" +
        encodeURIComponent(query.trim());
      const response = await fetch(url);
      const data = await response.json();
      renderSuggestions(Array.isArray(data[1]) ? data[1] : []);
    } catch (error) {
      suggestions.classList.add("d-none");
    }
  }

  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => searchCategories(input.value), 300);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addCategory(input.value);
      input.value = "";
      suggestions.classList.add("d-none");
    } else if (event.key === "Backspace" && input.value === "" && categories.length > 0) {
      categories.pop();
      renderChips();
    }
  });

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) {
      suggestions.classList.add("d-none");
    }
  });

  return {
    element: wrapper,
    getCategories: () => [...categories],
  };
}

function buildStagedCard(file) {
  const card = document.createElement("div");
  card.className = "staged-card";
  card.dataset.fileId = file.id;

  const thumb = generateGdriveThumbNailLink(file.id);
  const safeName = escapeHtml(file.name);
  const username = escapeHtml(USERNAME);

  card.innerHTML = `
    <div class="row g-3">
      <div class="col-12 col-md-3">
        <img class="staged-thumb" src="${escapeHtml(thumb)}" alt="${safeName}" loading="lazy" />
      </div>
      <div class="col-12 col-md-9">
        <div class="row g-3">
          <div class="col-12">
            <label class="staged-field-label" for="title-${escapeHtml(file.id)}">Image title *</label>
            <input class="form-control" id="title-${escapeHtml(file.id)}" data-field="title" type="text" value="${safeName}" required />
          </div>
          <div class="col-12">
            <label class="staged-field-label" for="description-${escapeHtml(file.id)}">Description *</label>
            <textarea class="form-control" id="description-${escapeHtml(file.id)}" data-field="description" rows="2" required></textarea>
          </div>
          <div class="col-12">
            <div class="staged-field-label">Release rights *</div>
            <div class="form-check">
              <input class="form-check-input" type="radio" id="own-work-${escapeHtml(file.id)}" name="release-rights-${escapeHtml(file.id)}" value="own-work" />
              <label class="form-check-label" for="own-work-${escapeHtml(file.id)}">This file is my own work.</label>
            </div>
            <div class="form-check">
              <input class="form-check-input" type="radio" id="not-own-work-${escapeHtml(file.id)}" name="release-rights-${escapeHtml(file.id)}" value="not-own-work" checked />
              <label class="form-check-label" for="not-own-work-${escapeHtml(file.id)}">This file is not my own work.</label>
            </div>
            <div class="alert alert-light border mt-2 mb-0 d-none" data-block="declaration">
              I, ${username}, the copyright holder of this work, irrevocably grant anyone the right to use this work under the license selected below.
            </div>
          </div>
          <div class="col-12" data-block="author">
            <label class="staged-field-label" for="author-${escapeHtml(file.id)}">Author *</label>
            <input class="form-control" id="author-${escapeHtml(file.id)}" data-field="author" type="text" required />
          </div>
          <div class="col-12" data-block="source">
            <label class="staged-field-label" for="source-${escapeHtml(file.id)}">Source *</label>
            <input class="form-control" id="source-${escapeHtml(file.id)}" data-field="source" type="text" required />
          </div>
          <div class="col-12 col-md-6">
            <label class="staged-field-label" for="license-${escapeHtml(file.id)}">License *</label>
            <select class="form-select" id="license-${escapeHtml(file.id)}" data-field="license" required></select>
          </div>
          <div class="col-12 col-md-6">
            <label class="staged-field-label" for="dateCreated-${escapeHtml(file.id)}">Date created or first published *</label>
            <input class="form-control" type="date" id="dateCreated-${escapeHtml(file.id)}" data-field="date" required />
          </div>
          <div class="col-12">
            <label class="staged-field-label">Categories</label>
            <div data-block="categories"></div>
          </div>
          <div class="col-12 col-md-4">
            <label class="staged-field-label" for="latitude-${escapeHtml(file.id)}">Latitude</label>
            <input class="form-control" id="latitude-${escapeHtml(file.id)}" data-field="latitude" type="number" step="any" min="-90" max="90" placeholder="0.0" />
          </div>
          <div class="col-12 col-md-4">
            <label class="staged-field-label" for="longitude-${escapeHtml(file.id)}">Longitude</label>
            <input class="form-control" id="longitude-${escapeHtml(file.id)}" data-field="longitude" type="number" step="any" min="-180" max="180" placeholder="0.0" />
          </div>
          <div class="col-12 col-md-4">
            <label class="staged-field-label" for="heading-${escapeHtml(file.id)}">Heading</label>
            <input class="form-control" id="heading-${escapeHtml(file.id)}" data-field="heading" type="number" step="any" min="0" max="360" placeholder="0.0" />
          </div>
          <div class="col-12">
            <button type="button" class="btn btn-outline-danger" data-action="remove">Delete</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const categoryPicker = createCategoryPicker();
  card.querySelector('[data-block="categories"]').appendChild(categoryPicker.element);
  categoryPickers.set(file.id, categoryPicker);

  card.querySelectorAll('input[type="radio"]').forEach((radio) => {
    radio.addEventListener("change", () => updateRights(card));
  });
  card.querySelector('[data-field="date"]').addEventListener("change", (event) => {
    validateDateInput(event.target);
  });
  card.querySelector('[data-action="remove"]').addEventListener("click", () => {
    removeRow(file.id);
  });

  fillLicenseOptions(card.querySelector('[data-field="license"]'), false);
  return card;
}

function renderStagedFiles() {
  const container = document.getElementById("picked-files-table");
  const existingIds = new Set(
    Array.from(container.querySelectorAll(".staged-card")).map((card) => card.dataset.fileId)
  );
  const validIds = new Set(pickedFiles.map((file) => file.id));

  container.querySelectorAll(".staged-card").forEach((card) => {
    if (!validIds.has(card.dataset.fileId)) {
      card.remove();
      categoryPickers.delete(card.dataset.fileId);
    }
  });

  pickedFiles.forEach((file) => {
    if (!existingIds.has(file.id)) {
      container.appendChild(buildStagedCard(file));
    }
  });
  updateUploadButtonState();
}

function removeRow(fileId) {
  const index = pickedFiles.findIndex((file) => file.id === fileId);
  if (index !== -1) {
    pickedFiles.splice(index, 1);
  }
  const card = document.querySelector(`.staged-card[data-file-id="${CSS.escape(fileId)}"]`);
  if (card) card.remove();
  categoryPickers.delete(fileId);
  updateUploadButtonState();
  if (pickedFiles.length === 0) {
    document.querySelector(".step-3").classList.add("d-none");
    document.querySelector(".step-1-2").classList.remove("d-none");
    updateStepIndicator(1);
  }
}

function showUploadAlert(message) {
  const alert = document.getElementById("upload-alert");
  alert.textContent = message;
  alert.classList.toggle("d-none", !message);
}

function collectStagedFiles() {
  const cards = Array.from(document.querySelectorAll("#picked-files-table .staged-card"));
  return cards.map((card) => {
    const fileId = card.dataset.fileId;
    const value = (field) => {
      const el = card.querySelector(`[data-field="${field}"]`);
      return el ? el.value.trim() : "";
    };
    return {
      id: fileId,
      date_created: value("date"),
      license: value("license"),
      name: value("title"),
      description: value("description"),
      author: value("author"),
      source: value("source"),
      categories: categoryPickers.get(fileId)?.getCategories() || [],
      location: {
        latitude: value("latitude"),
        longitude: value("longitude"),
        heading: value("heading"),
      },
    };
  });
}

function findFirstInvalidCard() {
  for (const card of document.querySelectorAll("#picked-files-table .staged-card")) {
    const requiredFields = ["title", "description", "license", "date"];
    const ownWork = card.querySelector('input[type="radio"][value="own-work"]').checked;
    if (!ownWork) requiredFields.push("author", "source");
    for (const field of requiredFields) {
      const input = card.querySelector(`[data-field="${field}"]`);
      if (input && !input.value.trim()) {
        return input;
      }
    }
  }
  return null;
}

function getCookie(name) {
  const cookies = document.cookie.split(";").map((c) => c.trim());
  for (const cookie of cookies) {
    if (cookie.startsWith(name + "=")) {
      return decodeURIComponent(cookie.substring(name.length + 1));
    }
  }
  return null;
}

async function uploadFiles(event) {
  if (event) event.preventDefault();
  showUploadAlert("");

  const invalid = findFirstInvalidCard();
  if (invalid) {
    showUploadAlert("Please fill in all required fields before uploading.");
    invalid.focus();
    return;
  }

  const button = document.getElementById("upload-button");
  const icon = button.querySelector("i");
  button.disabled = true;
  icon.classList.remove("fa-arrow-right");
  icon.classList.add("fa-spinner", "fa-spin");

  const config = document.getElementById("upload-config").dataset;
  const apiUrl = `${config.apiScheme}://${config.apiHost}${config.apiUrl}`;
  const stagedFiles = collectStagedFiles();

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCookie("csrftoken") || "",
      },
      body: JSON.stringify({ fileList: stagedFiles, token: accessToken }),
    });
    if (!response.ok) {
      throw new Error(`Upload request failed with status ${response.status}`);
    }
    const data = await response.json();
    renderUploadResults(data);
    showResultsStep();
  } catch (error) {
    showUploadAlert("Upload failed: " + error.message);
  } finally {
    button.disabled = false;
    icon.classList.remove("fa-spinner", "fa-spin");
    icon.classList.add("fa-arrow-right");
  }
}

function renderUploadResults(data) {
  const resultsBody = document.getElementById("results-body");
  const errorBody = document.getElementById("error-body");
  const resultsPanel = document.getElementById("results-panel");
  const errorPanel = document.getElementById("error-panel");
  resultsBody.innerHTML = "";
  errorBody.innerHTML = "";

  let successCount = 0;
  let errorCount = 0;

  data.forEach((item) => {
    const row = document.createElement("tr");
    if (item.status === "SUCCESS") {
      successCount++;
      const imageUrl = item.details?.url || generateGdriveThumbNailLink(item.id);
      const descriptionUrl = item.details?.descriptionurl || "#";
      row.innerHTML = `
        <td><img src="${escapeHtml(imageUrl)}" class="rounded" width="50" height="50" alt="" /></td>
        <td>${escapeHtml(item.name)}</td>
        <td><a href="${escapeHtml(descriptionUrl)}" target="_blank" rel="noopener noreferrer">Show uploaded file</a></td>
      `;
      resultsBody.appendChild(row);
    } else {
      errorCount++;
      row.innerHTML = `
        <td><img src="${escapeHtml(generateGdriveThumbNailLink(item.id))}" class="rounded" width="50" height="50" alt="" /></td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.details)}</td>
      `;
      errorBody.appendChild(row);
    }
  });

  resultsPanel.classList.toggle("d-none", successCount === 0);
  errorPanel.classList.toggle("d-none", errorCount === 0);
}

function loadExternalScript(src, onload) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.defer = true;
  script.onload = onload;
  document.head.appendChild(script);
}

document.addEventListener("DOMContentLoaded", () => {
  const chooseButton = document.getElementById("choose-photos-button");
  if (chooseButton) {
    chooseButton.addEventListener("click", onGoogleUploadButtonClick);
    loadExternalScript("https://apis.google.com/js/api.js", gapiLoaded);
    loadExternalScript("https://accounts.google.com/gsi/client", gisLoaded);
  }
  const addMoreButton = document.getElementById("add-more-button");
  if (addMoreButton) {
    addMoreButton.addEventListener("click", onAddMore);
  }
  const uploadForm = document.getElementById("upload-form");
  if (uploadForm) {
    uploadForm.addEventListener("submit", uploadFiles);
  }
  updateUploadButtonState();
});
