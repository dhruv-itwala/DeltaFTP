import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

export const getNetworkInfo = async () => {
  const { data } = await api.get('/network');
  return data;
};

export const scanNetwork = async (params = {}) => {
  const { data } = await api.post('/scan', params);
  return data;
};

export const probeHost = async (ip, port) => {
  const { data } = await api.post('/probe', { ip, port });
  return data;
};

export const getSavedDevices = async () => {
  const { data } = await api.get('/devices');
  return data.devices;
};

export const saveDevice = async (device) => {
  const { data } = await api.post('/devices', device);
  return data.device;
};

export const deleteDevice = async (id) => {
  const { data } = await api.delete(`/devices/${id}`);
  return data;
};

export const testFtpConnection = async (credentials) => {
  const { data } = await api.post('/ftp/test', credentials);
  return data;
};

export const listFtpDirectory = async (credentials, path = '/') => {
  const { data } = await api.post('/ftp/list', { ...credentials, path });
  return data;
};

export const getPreviewUrl = (credentials, filePath) => {
  const params = new URLSearchParams({
    host: credentials.host,
    port: credentials.port,
    user: credentials.user || 'anonymous',
    password: credentials.password || '',
    path: filePath
  });
  return `/api/ftp/preview?${params.toString()}`;
};

export const getDownloadUrl = (credentials, filePath) => {
  const params = new URLSearchParams({
    host: credentials.host,
    port: credentials.port,
    user: credentials.user || 'anonymous',
    password: credentials.password || '',
    path: filePath
  });
  return `/api/ftp/download?${params.toString()}`;
};

export const getUploadProgress = async (uploadId) => {
  const { data } = await api.get(`/ftp/upload-progress/${uploadId}`);
  return data;
};

export const uploadFtpFile = async (credentials, targetPath, file, uploadId, relativePath = '') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('targetPath', targetPath);
  formData.append('host', credentials.host);
  formData.append('port', credentials.port);
  formData.append('user', credentials.user || 'anonymous');
  formData.append('password', credentials.password || '');
  if (relativePath) {
    formData.append('relativePath', relativePath);
  }
  if (uploadId) {
    formData.append('uploadId', uploadId);
  }

  const { data } = await api.post('/ftp/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return data;
};

export const saveFtpTextFile = async (credentials, remotePath, content) => {
  const { data } = await api.post('/ftp/save-text', {
    ...credentials,
    path: remotePath,
    content
  });
  return data;
};

export const downloadZipArchive = async (credentials, paths, zipName = 'DeltaFTP_Archive.zip') => {
  const response = await api.post('/ftp/download-zip', {
    ...credentials,
    paths,
    zipName
  }, {
    responseType: 'blob'
  });

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', zipName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const transferDirectBetweenServers = async (srcCredentials, srcPath, destCredentials, destPath, transferId) => {
  const { data } = await api.post('/ftp/transfer-direct', {
    srcCredentials,
    srcPath,
    destCredentials,
    destPath,
    transferId
  });
  return data;
};

export const checkDeviceHeartbeat = async (devices) => {
  const { data } = await api.post('/heartbeat', { devices });
  return data.statuses;
};

export const createFtpDir = async (credentials, remotePath) => {
  const { data } = await api.post('/ftp/mkdir', { ...credentials, path: remotePath });
  return data;
};

export const deleteFtpItem = async (credentials, remotePath, isDirectory = false) => {
  const { data } = await api.post('/ftp/delete', { ...credentials, path: remotePath, isDirectory });
  return data;
};

export const renameFtpItem = async (credentials, oldPath, newPath) => {
  const { data } = await api.post('/ftp/rename', { ...credentials, oldPath, newPath });
  return data;
};
