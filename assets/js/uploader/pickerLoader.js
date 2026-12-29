// Google Drive Picker integration.
const pickedFiles = [];
let tokenClient;
let accessToken = null;
let pickerInited = false;
let gisInited = false;
let picker;

const UPLOAD_CONFIG = document.getElementById("upload-config").dataset;
const API_KEY = UPLOAD_CONFIG.developerKey;
const CLIENT_ID = UPLOAD_CONFIG.clientId;
const APP_ID = UPLOAD_CONFIG.googleAppId;
const SCOPE =
  "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.photos.readonly";

function showPickerError(message) {
  const alert = document.getElementById("upload-alert");
  if (!alert) {
    window.alert(message);
    return;
  }
  alert.textContent = message;
  alert.classList.remove("d-none");
}

function onGoogleUploadButtonClick() {
  if (!gisInited) {
    showPickerError("Google sign-in is still loading. Please try again in a moment.");
    return;
  }
  tokenClient.callback = async (response) => {
    if (response.error !== undefined) {
      showPickerError("Google authorization failed: " + (response.error_description || response.error));
      return;
    }
    accessToken = response.access_token;
    await createPicker();
  };

  if (accessToken === null) {
    tokenClient.requestAccessToken({ prompt: "consent" });
  } else {
    tokenClient.requestAccessToken({ prompt: "" });
  }
}

function onAddMore() {
  if (picker) {
    picker.setVisible(true);
  }
}

function gisLoaded() {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPE,
    callback: "",
    error_callback: (error) => {
      showPickerError("Google sign-in failed to initialize.");
      console.error(error);
    },
  });
  gisInited = true;
}

function gapiLoaded() {
  gapi.load("client:picker", initializePicker);
}

async function initializePicker() {
  await gapi.client.load("https://www.googleapis.com/discovery/v1/apis/drive/v3/rest");
  pickerInited = true;
}

function createPicker() {
  const view = new google.picker.View(google.picker.ViewId.DOCS);
  view.setMimeTypes("image/jpeg,image/jpg,image/gif,image/png,image/bmp");
  picker = new google.picker.PickerBuilder()
    .enableFeature(google.picker.Feature.NAV_HIDDEN)
    .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
    .setDeveloperKey(API_KEY)
    .setAppId(APP_ID)
    .setOAuthToken(accessToken)
    .addView(view)
    .addView(new google.picker.DocsUploadView())
    .setCallback(pickerCallback)
    .build();
  picker.setVisible(true);
}

function generateGdriveThumbNailLink(itemId) {
  return `https://drive.google.com/thumbnail?authuser=0&sz=w200-h200&id=${encodeURIComponent(itemId)}`;
}

async function pickerCallback(data) {
  if (data.action === google.picker.Action.PICKED) {
    data.docs.forEach((item) => {
      if (!pickedFiles.some((file) => file.id === item.id)) {
        pickedFiles.push({ name: item.name, id: item.id });
      }
    });
    showStagingStep();
    renderStagedFiles();
  }
}
