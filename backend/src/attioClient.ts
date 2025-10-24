import axios, { AxiosInstance } from 'axios';
import { AttioObject, AttioList, AttioAttribute, WorkspaceData } from './types';

export class AttioClient {
  private client: AxiosInstance;

  constructor(apiKey: string) {
    this.client = axios.create({
      baseURL: 'https://api.attio.com/v2',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async getObjects(): Promise<AttioObject[]> {
    try {
      const response = await this.client.get('/objects');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching objects:', error);
      throw new Error('Failed to fetch objects from Attio API');
    }
  }

  async getLists(objectSlug: string): Promise<AttioList[]> {
    try {
      const response = await this.client.get(`/objects/${objectSlug}/lists`);
      return response.data.data || [];
    } catch (error) {
      console.error(`Error fetching lists for object ${objectSlug}:`, error);
      return [];
    }
  }

  async getAttributes(objectSlug: string): Promise<AttioAttribute[]> {
    try {
      const response = await this.client.get(`/objects/${objectSlug}/attributes`);
      return response.data.data || [];
    } catch (error) {
      console.error(`Error fetching attributes for object ${objectSlug}:`, error);
      return [];
    }
  }

  async getRecordCount(objectSlug: string, listId?: string): Promise<number> {
    try {
      const url = listId
        ? `/objects/${objectSlug}/lists/${listId}/records`
        : `/objects/${objectSlug}/records`;

      const response = await this.client.get(url, {
        params: { limit: 1 }
      });

      return response.data.total || 0;
    } catch (error) {
      console.error(`Error fetching record count for ${objectSlug}:`, error);
      return 0;
    }
  }

  async scanWorkspace(): Promise<WorkspaceData> {
    console.log('Starting workspace scan...');

    // Get all objects
    const objects = await this.getObjects();
    console.log(`Found ${objects.length} objects`);

    // Get all lists and attributes for each object
    const allLists: AttioList[] = [];
    const attributesByObject: Record<string, AttioAttribute[]> = {};

    for (const obj of objects) {
      const objectSlug = obj.api_slug;
      console.log(`Scanning object: ${objectSlug}`);

      // Get lists for this object
      const lists = await this.getLists(objectSlug);
      allLists.push(...lists);
      console.log(`  - Found ${lists.length} lists`);

      // Get attributes for this object
      const attributes = await this.getAttributes(objectSlug);
      attributesByObject[objectSlug] = attributes;
      console.log(`  - Found ${attributes.length} attributes`);
    }

    console.log('Workspace scan complete');

    return {
      objects,
      lists: allLists,
      attributes: attributesByObject,
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      await this.getObjects();
      return true;
    } catch (error) {
      return false;
    }
  }

  async getRecord(objectSlug: string, recordId: string): Promise<any> {
    try {
      const response = await this.client.get(`/objects/${objectSlug}/records/${recordId}`);
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching record ${recordId} from ${objectSlug}:`, error);
      throw new Error(`Failed to fetch record from Attio API`);
    }
  }

  async updateRecord(objectSlug: string, recordId: string, data: any): Promise<any> {
    try {
      const response = await this.client.patch(`/objects/${objectSlug}/records/${recordId}`, data);
      return response.data.data;
    } catch (error) {
      console.error(`Error updating record ${recordId}:`, error);
      throw new Error(`Failed to update record in Attio API`);
    }
  }
}
