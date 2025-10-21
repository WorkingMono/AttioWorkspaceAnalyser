import {
  WorkspaceData,
  UsageStats,
  CleanupRecommendation,
  AnalysisResult,
  AttioObject,
  AttioList,
  AttioAttribute,
} from './types';

export class WorkspaceAnalyzer {
  private workspaceData: WorkspaceData;

  constructor(workspaceData: WorkspaceData) {
    this.workspaceData = workspaceData;
  }

  analyze(): AnalysisResult {
    const usageStats = this.calculateUsageStats();
    const recommendations = this.generateRecommendations();

    return {
      workspaceData: this.workspaceData,
      usageStats,
      recommendations,
      analysisDate: new Date().toISOString(),
    };
  }

  private calculateUsageStats(): UsageStats {
    const totalAttributes = Object.values(this.workspaceData.attributes).reduce(
      (sum, attrs) => sum + attrs.length,
      0
    );

    return {
      totalObjects: this.workspaceData.objects.length,
      totalLists: this.workspaceData.lists.length,
      totalAttributes,
      unusedObjects: 0, // To be calculated based on record counts
      unusedLists: 0,
      emptyAttributes: 0,
    };
  }

  private generateRecommendations(): CleanupRecommendation[] {
    const recommendations: CleanupRecommendation[] = [];

    // Analyze objects
    recommendations.push(...this.analyzeObjects());

    // Analyze lists
    recommendations.push(...this.analyzeLists());

    // Analyze attributes
    recommendations.push(...this.analyzeAttributes());

    // Sort by severity
    return recommendations.sort((a, b) => {
      const severityOrder = { high: 0, medium: 1, low: 2 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    });
  }

  private analyzeObjects(): CleanupRecommendation[] {
    const recommendations: CleanupRecommendation[] = [];

    // Check for objects that haven't been updated in a long time
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    for (const obj of this.workspaceData.objects) {
      const updatedAt = obj.updated_at || obj.created_at;
      const lastUpdate = new Date(updatedAt);

      if (lastUpdate < sixMonthsAgo) {
        recommendations.push({
          type: 'object',
          severity: 'medium',
          title: `Stale Object: ${obj.singular_noun}`,
          description: `The object "${obj.singular_noun}" hasn't been updated in over 6 months.`,
          itemId: obj.id.object_id,
          itemName: obj.singular_noun,
          reason: `Last updated: ${lastUpdate.toLocaleDateString()}`,
          actionSteps: [
            'Review if this object is still needed',
            'Check if there are any active records',
            'Consider archiving or deleting if no longer in use',
            'Update or consolidate with other similar objects',
          ],
          potentialImpact: 'Removing unused objects reduces clutter and improves workspace organization.',
        });
      }
    }

    return recommendations;
  }

  private analyzeLists(): CleanupRecommendation[] {
    const recommendations: CleanupRecommendation[] = [];

    // Check for lists that haven't been accessed recently
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    for (const list of this.workspaceData.lists) {
      const lastAccessed = list.workspace_member_access?.last_accessed_at;

      if (lastAccessed) {
        const lastAccessDate = new Date(lastAccessed);

        if (lastAccessDate < threeMonthsAgo) {
          recommendations.push({
            type: 'list',
            severity: 'low',
            title: `Rarely Accessed List: ${list.name}`,
            description: `The list "${list.name}" hasn't been accessed in over 3 months.`,
            itemId: list.id.list_id,
            itemName: list.name,
            reason: `Last accessed: ${lastAccessDate.toLocaleDateString()}`,
            actionSteps: [
              'Review the purpose of this list',
              'Check if team members still need access',
              'Consider archiving if no longer actively used',
              'Merge with other similar lists if possible',
            ],
            potentialImpact: 'Archiving unused lists simplifies navigation and reduces maintenance overhead.',
          });
        }
      }

      // Check for recently created lists that might be duplicates
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      const createdAt = new Date(list.created_at);

      if (createdAt > oneMonthAgo) {
        const similarLists = this.workspaceData.lists.filter(
          (l) =>
            l.id.list_id !== list.id.list_id &&
            l.parent_object === list.parent_object &&
            this.isSimilarName(l.name, list.name)
        );

        if (similarLists.length > 0) {
          recommendations.push({
            type: 'list',
            severity: 'medium',
            title: `Potential Duplicate List: ${list.name}`,
            description: `The list "${list.name}" has a similar name to other lists in the same object.`,
            itemId: list.id.list_id,
            itemName: list.name,
            reason: `Similar to: ${similarLists.map((l) => l.name).join(', ')}`,
            actionSteps: [
              'Review if this is a duplicate of an existing list',
              'Check if the data can be merged into an existing list',
              'Rename to differentiate if it serves a different purpose',
              'Delete if it was created by mistake',
            ],
            potentialImpact: 'Removing duplicate lists prevents confusion and data fragmentation.',
          });
        }
      }
    }

    return recommendations;
  }

  private analyzeAttributes(): CleanupRecommendation[] {
    const recommendations: CleanupRecommendation[] = [];

    for (const [objectSlug, attributes] of Object.entries(this.workspaceData.attributes)) {
      const object = this.workspaceData.objects.find((o) => o.api_slug === objectSlug);
      const objectName = object?.singular_noun || objectSlug;

      // Check for custom attributes that are not required
      const customAttributes = attributes.filter(
        (attr) => !attr.is_system_attribute && !attr.is_required
      );

      if (customAttributes.length > 10) {
        recommendations.push({
          type: 'attribute',
          severity: 'medium',
          title: `Many Optional Attributes in ${objectName}`,
          description: `The object "${objectName}" has ${customAttributes.length} optional custom attributes.`,
          itemId: objectSlug,
          itemName: objectName,
          reason: 'Too many optional fields can make data entry confusing',
          actionSteps: [
            'Review which attributes are actively being used',
            'Remove attributes that are rarely populated',
            'Consider making important attributes required',
            'Group related attributes using sections or tabs',
          ],
          potentialImpact: 'Streamlining attributes improves data quality and user experience.',
        });
      }

      // Check for duplicate or similar attribute names
      for (let i = 0; i < attributes.length; i++) {
        for (let j = i + 1; j < attributes.length; j++) {
          if (this.isSimilarName(attributes[i].title, attributes[j].title)) {
            recommendations.push({
              type: 'attribute',
              severity: 'high',
              title: `Similar Attributes in ${objectName}`,
              description: `Attributes "${attributes[i].title}" and "${attributes[j].title}" have similar names.`,
              itemId: attributes[i].id.attribute_id,
              itemName: attributes[i].title,
              reason: 'Similar names can cause confusion and data entry errors',
              actionSteps: [
                'Review if these attributes serve different purposes',
                'Consider merging if they represent the same data',
                'Rename to clearly differentiate their purposes',
                'Add descriptions to clarify usage',
              ],
              potentialImpact: 'Eliminating ambiguous attributes improves data consistency.',
            });
          }
        }
      }

      // Check for attributes with complex configurations that might be unused
      const complexAttributes = attributes.filter(
        (attr) =>
          !attr.is_system_attribute &&
          (attr.is_multiselect || attr.is_unique) &&
          !attr.is_required
      );

      for (const attr of complexAttributes) {
        recommendations.push({
          type: 'attribute',
          severity: 'low',
          title: `Complex Optional Attribute: ${attr.title}`,
          description: `The attribute "${attr.title}" in "${objectName}" has special constraints but is optional.`,
          itemId: attr.id.attribute_id,
          itemName: attr.title,
          reason: attr.is_unique
            ? 'Unique constraint on optional field'
            : 'Multiselect field adds complexity',
          actionSteps: [
            'Verify this attribute is being actively used',
            'Consider making it required if it\'s important for data quality',
            'Remove if it was added for a feature that\'s no longer needed',
            'Document its purpose and usage guidelines',
          ],
          potentialImpact: 'Removing unused complex fields simplifies the data model.',
        });
      }
    }

    return recommendations;
  }

  private isSimilarName(name1: string, name2: string): boolean {
    const normalize = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9]/g, '');

    const n1 = normalize(name1);
    const n2 = normalize(name2);

    // Check if one contains the other
    if (n1.includes(n2) || n2.includes(n1)) {
      return true;
    }

    // Simple Levenshtein distance for short strings
    if (n1.length < 15 && n2.length < 15) {
      return this.levenshteinDistance(n1, n2) <= 2;
    }

    return false;
  }

  private levenshteinDistance(s1: string, s2: string): number {
    const m = s1.length;
    const n = s2.length;
    const dp: number[][] = Array(m + 1)
      .fill(null)
      .map(() => Array(n + 1).fill(0));

    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1;
        }
      }
    }

    return dp[m][n];
  }
}
