import requireAuth from "../../middlewares/auth.js";
import {expect,test,describe} from '@jest/globles';
describe("Testing authenticate middleware", () => {
    let req;
    let res;
    let next;
    beforeAll(()=>{
        res={
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        }
        next=jest.fn();
    })
    req={
        headers: {}
    };
    res={
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };
    next=jest.fn();
    test("Auth head is missing",()=>
    {
        expect(next).not.toHaveBeenCalled();
    });
    test("Auth token structure is invalid",()=>
    {
        req={headers: {authorization: "tokenGoseHere"}};
        requireAuth(req,res,next);
        expect(res.status).toBe(401);
        expect(res.json).toHaveBeenCalledWith({ message: "login required" });
        expect(next).not.toHaveBeenCalled();

    });
    test("Auth token is valid",()=>
    {
        let token="eyjhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY0YjQ3YjE4ZDAwMDAwMDAwMDAwMDAiLCJuYW1lIjoiSm9obiBEb2UiLCJlbWFpbCI6ImpvaG5kb2VAZXhhbXBsZS5jb20iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE2OTk5OTk5OTksImV4cCI6MTcwMDAwMDAwMH0.abc123def456ghi789jkl012mno345pqr678stu901vwx234yz567890";
        req={headers: {authorization: `Bearer ${token}`}};
        requireAuth(req,res,next);
        expect(next).toHaveBeenCalledTimes(1);
    });
});
