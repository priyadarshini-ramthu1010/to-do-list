from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from bson.objectid import ObjectId
from .db import tasks_collection

def serialize_task(task):
    """Converts MongoDB ObjectID _id to string id for JSON serialization."""
    if task:
        task['id'] = str(task['_id'])
        del task['_id']
    return task

@api_view(['GET'])
def get_tasks(request):
    """Display all available tasks."""
    try:
        tasks = list(tasks_collection.find())
        serialized_tasks = [serialize_task(task) for task in tasks]
        return Response(serialized_tasks, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
def add_task(request):
    """Add a new task to the To-Do list."""
    data = request.data
    title = data.get('title')
    description = data.get('description', '')
    priority = data.get('priority', 'Medium')
    task_status = data.get('status', 'Pending')
    
    if not title:
        return Response({"error": "Title is required"}, status=status.HTTP_400_BAD_REQUEST)
        
    if priority not in ['High', 'Medium', 'Low']:
        return Response({"error": "Priority must be High, Medium, or Low"}, status=status.HTTP_400_BAD_REQUEST)
        
    if task_status not in ['Pending', 'Completed']:
        return Response({"error": "Status must be Pending or Completed"}, status=status.HTTP_400_BAD_REQUEST)

    task_doc = {
        "title": title.strip(),
        "description": description.strip(),
        "priority": priority,
        "status": task_status
    }
    
    try:
        result = tasks_collection.insert_one(task_doc)
        task_doc['id'] = str(result.inserted_id)
        if '_id' in task_doc:
            del task_doc['_id']
        return Response(task_doc, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['PUT'])
def update_task(request, task_id):
    """Update the task title, description, priority, or status."""
    try:
        oid = ObjectId(task_id)
    except Exception:
        return Response({"error": "Invalid task ID format"}, status=status.HTTP_400_BAD_REQUEST)
        
    data = request.data
    update_fields = {}
    
    if 'title' in data:
        update_fields['title'] = data['title'].strip()
    if 'description' in data:
        update_fields['description'] = data['description'].strip()
    if 'priority' in data:
        if data['priority'] not in ['High', 'Medium', 'Low']:
            return Response({"error": "Priority must be High, Medium, or Low"}, status=status.HTTP_400_BAD_REQUEST)
        update_fields['priority'] = data['priority']
    if 'status' in data:
        if data['status'] not in ['Pending', 'Completed']:
            return Response({"error": "Status must be Pending or Completed"}, status=status.HTTP_400_BAD_REQUEST)
        update_fields['status'] = data['status']
        
    if not update_fields:
        return Response({"error": "No fields provided to update"}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = tasks_collection.update_one({"_id": oid}, {"$set": update_fields})
        if result.matched_count == 0:
            return Response({"error": "Task not found"}, status=status.HTTP_404_NOT_FOUND)
            
        updated_task = tasks_collection.find_one({"_id": oid})
        return Response(serialize_task(updated_task), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['DELETE'])
def delete_task(request, task_id):
    """Delete a task using its unique ID."""
    try:
        oid = ObjectId(task_id)
    except Exception:
        return Response({"error": "Invalid task ID format"}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        result = tasks_collection.delete_one({"_id": oid})
        if result.deleted_count == 0:
            return Response({"error": "Task not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": "Task deleted successfully"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
def seed_tasks(request):
    """Seed the database with default testing data."""
    test_tasks = [
        {
            "title": "Complete Django Assignment",
            "description": "Finish CRUD APIs using Django REST Framework",
            "priority": "High",
            "status": "Pending"
        },
        {
            "title": "Prepare Interview",
            "description": "Practice JavaScript interview questions",
            "priority": "Medium",
            "status": "Pending"
        },
        {
            "title": "Buy Groceries",
            "description": "Purchase vegetables, fruits, and milk",
            "priority": "Low",
            "status": "Completed"
        },
        {
            "title": "Workout",
            "description": "Go to the gym for one hour",
            "priority": "High",
            "status": "Pending"
        },
        {
            "title": "Read Python Notes",
            "description": "Study Django Models and Serializers",
            "priority": "Medium",
            "status": "Completed"
        }
    ]
    try:
        inserted_tasks = []
        for task in test_tasks:
            # Check if task already exists with this exact title and description
            if not tasks_collection.find_one({"title": task["title"]}):
                result = tasks_collection.insert_one(task)
                task_copy = task.copy()
                task_copy['id'] = str(result.inserted_id)
                if '_id' in task_copy:
                    del task_copy['_id']
                inserted_tasks.append(task_copy)
        return Response({
            "message": f"Seeded {len(inserted_tasks)} tasks successfully",
            "tasks": inserted_tasks
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
