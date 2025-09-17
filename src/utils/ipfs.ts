// Pinata IPFS upload service
const PINATA_API_URL = 'https://api.pinata.cloud/pinning/pinFileToIPFS';

// Upload file to IPFS using Pinata
const uploadToPinata = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const metadata = JSON.stringify({
    name: file.name,
  });
  formData.append('pinataMetadata', metadata);
  
  const options = JSON.stringify({
    cidVersion: 0,
  });
  formData.append('pinataOptions', options);

  const response = await fetch(PINATA_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${import.meta.env.VITE_PINATA_JWT}`,
    },
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.details || 'Failed to upload to IPFS');
  }
  
  const data = await response.json();
  return `https://ipfs.io/ipfs/${data.IpfsHash}`;
};

export const uploadToIPFS = async (file: File): Promise<string> => {
  try {
    if (!import.meta.env.VITE_PINATA_JWT) {
      throw new Error('Pinata JWT is not configured');
    }
    return await uploadToPinata(file);
  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    throw new Error('Failed to upload to IPFS');
  }
};

interface IPFSMetadata {
  name?: string;
  description?: string;
  image?: string;
  [key: string]: unknown;
}

export const uploadJSONToIPFS = async (data: IPFSMetadata): Promise<string> => {
  try {
    if (!import.meta.env.VITE_PINATA_JWT) {
      throw new Error('Pinata JWT is not configured');
    }
    
    const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_PINATA_JWT}`,
      },
      body: JSON.stringify({
        pinataContent: data,
        pinataMetadata: {
          name: 'metadata.json',
        },
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.details || 'Failed to upload JSON to IPFS');
    }
    
    const result = await response.json();
    return result.IpfsHash;
  } catch (error) {
    console.error('Error uploading JSON to IPFS:', error);
    throw new Error('Failed to upload JSON to IPFS');
  }
};