import {Router} from "express"
import Task from "../models/Task.js"
import logger from "../config/logger.js";
const router=Router()
let tasks=[
    {
    id:1,
    title:"Study js",
    description:"",
    status:"todo",
    owner:"Alex"
    },{
        id:2,
        title:"Create Frontend Modules",
        description:"",
        status:"todo",
        owner:"Alex"
    }
]

let nextId=3
router.get('/',(req,res)=>{
    Task.find().then((result)=>{
        res.json(result)
    }).catch((err)=>{
        logger.error("Could not load tasks:", err);
        res.status(400).json(err)
    })
});

router.get('/:id',(req,res)=>{
    Task.findById(req.params.id).then((result)=>{
        res.json(result)
    }).catch((err)=>{
        res.status(404).json({error:err})
    })
});
router.post("/wstask", (req, res) => {
    const { title, description = "", status = "To do", owner } = req.body;
    Task.create({
        title: title,
        description: description,
        status: status,
        owner: owner,
        userId: req.user?.id,
        workspaceId: req.user?.workspaceId,
        taskvisibility: "public"
    }).then((result)=>{
        res.json(result)
    }).catch((err)=>{
        res.status(400).json({error: err})
    })
});

router.post("/",(req,res)=>{
    const {
        title,
        description='',
        status='To do',
        owner
    } = req.body;
    tasks = [...tasks,{
        id:nextId++,
        title:title,
        description:description,
        status:status,
        owner:owner
    }]
    Task.create({
        title:title,
        description:description,
        status:status,
        owner:owner
    }).then((result)=>{
        res.json(result)
    }).catch((err)=>{
        res.status(400).json({error: err})
    })
})

router.delete('/:id',(req,res)=>{
    Task.findByIdAndDelete(req.params.id).then((result)=>{
        if(!result)
        {
            return res.status(404).json({message:"Task not found"})
        }
        res.json({message:"Deleted successfully",tasks:result})
    }).catch((err)=>{
        res.status(400).json({error: err})
    })
});

export default router;
