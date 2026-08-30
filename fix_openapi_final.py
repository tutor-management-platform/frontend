import json
import sys

def merge():
    with open('/Users/dmdwsk/Desktop/Dyploma/frontend/openapi.json', 'r') as f:
        content = f.read()

    # Split by conflict markers
    parts = content.split('=======')
    if len(parts) != 2:
        print("Expected exactly 1 conflict marker =======")
        sys.exit(1)
        
    top_part = parts[0].split('<<<<<<<')[1].split('\n', 1)[1].strip()
    bottom_part = parts[1].split('>>>>>>>')[0].strip()
    
    try:
        hw_json = json.loads(top_part)
        dev_json = json.loads(bottom_part)
    except Exception as e:
        print("JSON parse error:", e)
        sys.exit(1)
        
    # Add homeworks paths to dev
    for path, path_item in hw_json.get('paths', {}).items():
        if 'homeworks' in path:
            dev_json['paths'][path] = path_item
            
    # Add homeworks schemas to dev
    for schema_name, schema_obj in hw_json.get('components', {}).get('schemas', {}).items():
        if 'Homework' in schema_name:
            dev_json['components']['schemas'][schema_name] = schema_obj
            
    # Apply our homeworks fixes
    hw_get_params = dev_json['paths']['/api/homeworks']['get']['parameters']
    has_workspace_id = any(p.get('name') == 'workspaceId' for p in hw_get_params)
    if not has_workspace_id:
        hw_get_params.insert(0, {
            "name": "workspaceId",
            "in": "query",
            "required": False,
            "schema": {
                "anyOf": [{"type": "string", "format": "uuid"}, {"type": "null"}],
                "title": "Workspaceid"
            }
        })
        
    hw_response = dev_json['components']['schemas']['HomeworkResponse']
    if 'workspaceName' in hw_response['properties']:
        del hw_response['properties']['workspaceName']
    if 'workspaceName' in hw_response.get('required', []):
        hw_response['required'].remove('workspaceName')
        
    with open('/Users/dmdwsk/Desktop/Dyploma/frontend/openapi.json', 'w') as f:
        json.dump(dev_json, f, separators=(',', ':'))

if __name__ == '__main__':
    merge()
